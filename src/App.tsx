import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { CartProvider, useCart } from './context/CartContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { HomeView } from './views/HomeView.tsx';
import { BuyBooksView } from './views/BuyBooksView.tsx';
import { SellBooksView } from './views/SellBooksView.tsx';
import { AboutView } from './views/AboutView.tsx';
import { BookDetailView } from './views/BookDetailView.tsx';
import { CheckoutView } from './views/CheckoutView.tsx';
import { MyOrdersView } from './views/MyOrdersView.tsx';
import { SellerStudioView } from './views/SellerStudioView.tsx';
import { AdminDashboardView } from './views/AdminDashboardView.tsx';
import { SmartKitabMark } from './components/ui/Primitives.tsx';
import { AppRoute } from './types.ts';

function AppShell() {
  const { dbUser, loading: authLoading, authError, signInWithGoogle, logout } =
    useAuth();
  const { totalCount, setDrawerOpen } = useCart();

  const [route, setRoute] = useState<AppRoute>('home');
  const [selectedBookId, setSelectedBookId] = useState<number | null>(null);
  const [buyFilters, setBuyFilters] = useState<{
    q?: string;
    categorySlug?: string;
    academicLevel?: string;
  }>({});

  const navigate = (next: AppRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenBuy = (filters?: {
    q?: string;
    categorySlug?: string;
    academicLevel?: string;
  }) => {
    setBuyFilters(filters || {});
    navigate('buy');
  };

  const handleOpenCategories = () => {
    if (route !== 'home') {
      setRoute('home');
      setTimeout(() => {
        document
          .getElementById('categories-section')
          ?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document
        .getElementById('categories-section')
        ?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#191815]">
      <Navbar
        currentRoute={route}
        onNavigate={(r) => {
          if (r === 'buy') setBuyFilters({});
          navigate(r);
        }}
        onSearchSubmit={(q) => handleOpenBuy({ q })}
        onOpenCategories={handleOpenCategories}
        cartCount={totalCount}
        onOpenCart={() => setDrawerOpen(true)}
        dbUser={dbUser}
        authLoading={authLoading}
        onSignIn={signInWithGoogle}
        onLogout={logout}
      />

      {authError && (
        <div className="bg-[#FEF2F2] border-b border-[#7C2D28]/30 px-6 py-2.5 text-center text-xs text-[#7C2D28]">
          {authError}
        </div>
      )}

      <main className="flex-1">
        {route === 'home' && (
          <HomeView
            onNavigateBuy={handleOpenBuy}
            onNavigateSell={() => navigate('sell')}
            onNavigateAbout={() => navigate('about')}
            onSelectBook={(id) => {
              setSelectedBookId(id);
              navigate('book_detail');
            }}
          />
        )}

        {route === 'buy' && (
          <BuyBooksView
            initialQuery={buyFilters.q}
            initialCategory={buyFilters.categorySlug}
            initialLevel={buyFilters.academicLevel}
            onSelectBook={(id) => {
              setSelectedBookId(id);
              navigate('book_detail');
            }}
          />
        )}

        {route === 'sell' && (
          <SellBooksView onNavigatePartner={() => navigate('partner')} />
        )}

        {route === 'about' && (
          <AboutView
            onNavigateBuy={() => handleOpenBuy()}
            onNavigateSell={() => navigate('sell')}
          />
        )}

        {route === 'book_detail' && selectedBookId !== null && (
          <BookDetailView
            bookId={selectedBookId}
            onBack={() => navigate('buy')}
            onSelectBook={(id) => {
              setSelectedBookId(id);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {route === 'checkout' && (
          <CheckoutView
            onBack={() => handleOpenBuy()}
            onOrderSuccess={() => navigate('orders')}
          />
        )}

        {route === 'orders' && (
          <MyOrdersView onBrowseCatalog={() => handleOpenBuy()} />
        )}

        {route === 'partner' && (
          <SellerStudioView onOpenAdmin={() => navigate('admin')} />
        )}

        {route === 'admin' && <AdminDashboardView />}
      </main>

      <CartDrawer onCheckout={() => navigate('checkout')} />

      <footer className="border-t border-[#DFD8CC] bg-[#F2EDE4] py-10 px-4 sm:px-6">
        <div className="max-w-[1320px] mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 items-start text-xs text-[#524E48]">
          <div className="md:col-span-5 space-y-2">
            <div className="inline-flex items-center gap-2 text-[#191815]">
              <SmartKitabMark className="w-4 h-4 text-[#1C4532]" />
              <span className="font-display text-base tracking-wide">
                SMART KITAB
              </span>
            </div>
            <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#1C4532]">
              READ MORE, PAY LESS.
            </p>
            <p className="max-w-sm leading-relaxed">
              Nepal&apos;s second-hand and academic book commerce platform
              helping readers buy affordable books and sell unused titles.
            </p>
          </div>

          <div className="md:col-span-4 space-y-2">
            <p className="font-semibold text-[#191815]">Explore</p>
            <div className="grid grid-cols-2 gap-y-1.5 gap-x-4">
              <button
                type="button"
                onClick={() => handleOpenBuy()}
                className="text-left hover:text-[#191815] cursor-pointer"
              >
                Buy Books
              </button>
              <button
                type="button"
                onClick={() => navigate('sell')}
                className="text-left hover:text-[#191815] cursor-pointer"
              >
                Sell Books
              </button>
              <button
                type="button"
                onClick={handleOpenCategories}
                className="text-left hover:text-[#191815] cursor-pointer"
              >
                Categories
              </button>
              <button
                type="button"
                onClick={() => navigate('about')}
                className="text-left hover:text-[#191815] cursor-pointer"
              >
                About
              </button>
              <button
                type="button"
                onClick={() => navigate('orders')}
                className="text-left hover:text-[#191815] cursor-pointer"
              >
                My Orders
              </button>
              <button
                type="button"
                onClick={() => navigate('partner')}
                className="text-left hover:text-[#191815] cursor-pointer"
              >
                Partner Bookstores
              </button>
            </div>
          </div>

          <div className="md:col-span-3 space-y-1.5">
            <p className="font-semibold text-[#191815]">Support &amp; Delivery</p>
            <p>Kathmandu Valley &amp; Nationwide Nepal</p>
            <p>Cash on Delivery (NPR)</p>
            {dbUser?.role === 'admin' && (
              <button
                type="button"
                onClick={() => navigate('admin')}
                className="pt-1 font-semibold text-[#1C4532] hover:underline cursor-pointer"
              >
                Open Admin Console →
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <AppShell />
      </CartProvider>
    </AuthProvider>
  );
}
