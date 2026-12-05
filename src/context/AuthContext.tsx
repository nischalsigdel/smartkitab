import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import { apiFetch } from '../lib/api.ts';
import { DbUser, SellerProfile } from '../types.ts';

interface AuthContextValue {
  firebaseUser: User | null;
  idToken: string | null;
  dbUser: DbUser | null;
  sellerProfile: SellerProfile | null;
  loading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  getFreshToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [idToken, setIdToken] = useState<string | null>(null);
  const [dbUser, setDbUser] = useState<DbUser | null>(null);
  const [sellerProfile, setSellerProfile] = useState<SellerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const syncWithBackend = useCallback(async (user: User | null) => {
    if (!user) {
      setIdToken(null);
      setDbUser(null);
      setSellerProfile(null);
      setLoading(false);
      return;
    }

    try {
      const token = await user.getIdToken();
      setIdToken(token);
      const me = await apiFetch<{ user: DbUser; sellerProfile: SellerProfile | null }>(
        '/api/me',
        { token }
      );
      setDbUser(me.user);
      setSellerProfile(me.sellerProfile);
      setAuthError(null);
    } catch (err) {
      console.error('Failed to synchronize profile:', err);
      setAuthError(
        err instanceof Error ? err.message : 'Could not verify your session.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      syncWithBackend(user);
    });
    return () => unsubscribe();
  }, [syncWithBackend]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      await syncWithBackend(cred.user);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Google Sign-In was cancelled.';
      setAuthError(message);
    }
  }, [syncWithBackend]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setIdToken(null);
    setDbUser(null);
    setSellerProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await syncWithBackend(auth.currentUser);
    }
  }, [syncWithBackend]);

  const getFreshToken = useCallback(async () => {
    if (!auth.currentUser) return null;
    const token = await auth.currentUser.getIdToken();
    setIdToken(token);
    return token;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        idToken,
        dbUser,
        sellerProfile,
        loading,
        authError,
        signInWithGoogle,
        logout,
        refreshProfile,
        getFreshToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
