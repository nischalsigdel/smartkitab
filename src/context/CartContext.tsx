import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../lib/api.ts';
import { CartItem } from '../types.ts';

interface CartContextValue {
  items: CartItem[];
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addItem: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
  updateQuantity: (listingId: number, quantity: number) => void;
  removeItem: (listingId: number) => void;
  clearCart: () => void;
  totalCount: number;
  subtotalCents: number;
  sellerGroups: {
    sellerId: number;
    storeName: string;
    items: CartItem[];
    subtotalCents: number;
    shippingCents: number;
  }[];
  shippingTotalCents: number;
  grandTotalCents: number;
  freeThresholdCents: number;
  shippingFeeCents: number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [shippingFeeCents, setShippingFeeCents] = useState(8000); // NPR 80
  const [freeThresholdCents, setFreeThresholdCents] = useState(200000); // NPR 2,000

  useEffect(() => {
    apiFetch<{
      codFeeCents: number;
      freeShippingThresholdCents: number;
    }>('/api/settings/public')
      .then((s) => {
        if (s.codFeeCents >= 0) setShippingFeeCents(s.codFeeCents);
        if (s.freeShippingThresholdCents > 0)
          setFreeThresholdCents(s.freeShippingThresholdCents);
      })
      .catch(() => {});
  }, []);

  const addItem = useCallback(
    (item: Omit<CartItem, 'quantity'>, quantity = 1) => {
      setItems((prev) => {
        const existing = prev.find((i) => i.listingId === item.listingId);
        if (existing) {
          const nextQty = Math.min(existing.stockQty, existing.quantity + quantity);
          return prev.map((i) =>
            i.listingId === item.listingId ? { ...i, quantity: nextQty } : i
          );
        }
        return [
          ...prev,
          { ...item, quantity: Math.min(item.stockQty, Math.max(1, quantity)) },
        ];
      });
      setDrawerOpen(true);
    },
    []
  );

  const updateQuantity = useCallback((listingId: number, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.listingId !== listingId));
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.listingId === listingId
          ? { ...i, quantity: Math.min(i.stockQty, quantity) }
          : i
      )
    );
  }, []);

  const removeItem = useCallback((listingId: number) => {
    setItems((prev) => prev.filter((i) => i.listingId !== listingId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const sellerGroups = useMemo(() => {
    const map = new Map<
      number,
      { sellerId: number; storeName: string; items: CartItem[] }
    >();
    for (const item of items) {
      const existing = map.get(item.sellerId);
      if (existing) {
        existing.items.push(item);
      } else {
        map.set(item.sellerId, {
          sellerId: item.sellerId,
          storeName: item.storeName,
          items: [item],
        });
      }
    }
    return Array.from(map.values()).map((group) => {
      const subtotalCents = group.items.reduce(
        (sum, i) => sum + i.priceCents * i.quantity,
        0
      );
      const shippingCents =
        subtotalCents >= freeThresholdCents ? 0 : shippingFeeCents;
      return {
        ...group,
        subtotalCents,
        shippingCents,
      };
    });
  }, [items, freeThresholdCents, shippingFeeCents]);

  const totalCount = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );

  const subtotalCents = useMemo(
    () => sellerGroups.reduce((sum, g) => sum + g.subtotalCents, 0),
    [sellerGroups]
  );

  const shippingTotalCents = useMemo(
    () => sellerGroups.reduce((sum, g) => sum + g.shippingCents, 0),
    [sellerGroups]
  );

  const grandTotalCents = subtotalCents + shippingTotalCents;

  return (
    <CartContext.Provider
      value={{
        items,
        drawerOpen,
        setDrawerOpen,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        totalCount,
        subtotalCents,
        sellerGroups,
        shippingTotalCents,
        grandTotalCents,
        freeThresholdCents,
        shippingFeeCents,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
