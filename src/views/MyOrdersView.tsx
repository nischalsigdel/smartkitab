import React, { useCallback, useEffect, useState } from 'react';
import { Package, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { apiFetch } from '../lib/api.ts';
import {
  formatCodStatus,
  formatCondition,
  formatFulfillmentStatus,
  formatPrice,
  formatShortDate,
} from '../lib/format.ts';
import { BuyerOrder } from '../types.ts';

interface MyOrdersViewProps {
  onBrowseCatalog: () => void;
}

export function MyOrdersView({ onBrowseCatalog }: MyOrdersViewProps) {
  const { dbUser, signInWithGoogle, getFreshToken } = useAuth();
  const [orders, setOrders] = useState<BuyerOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [reviewDraft, setReviewDraft] = useState<{
    subOrderId: number;
    bookId: number;
    title: string;
    rating: number;
    comment: string;
  } | null>(null);
  const [reviewSaving, setReviewSaving] = useState(false);

  const loadOrders = useCallback(async () => {
    if (!dbUser) return;
    setLoading(true);
    setError(null);
    try {
      const token = await getFreshToken();
      const data = await apiFetch<BuyerOrder[]>('/api/orders/mine', { token });
      setOrders(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load orders.');
    } finally {
      setLoading(false);
    }
  }, [dbUser, getFreshToken]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewDraft) return;
    setReviewSaving(true);
    try {
      const token = await getFreshToken();
      await apiFetch('/api/reviews', {
        method: 'POST',
        token,
        body: {
          subOrderId: reviewDraft.subOrderId,
          bookId: reviewDraft.bookId,
          rating: reviewDraft.rating,
          comment: reviewDraft.comment,
        },
      });
      setReviewDraft(null);
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post review.');
    } finally {
      setReviewSaving(false);
    }
  };

  if (!dbUser) {
    return (
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-display text-3xl text-[#191815]">
          Track Your Book Orders
        </h1>
        <p className="text-sm text-[#524E48] max-w-md mx-auto">
          Sign in with Google to inspect split seller shipments, Cash on
          Delivery NPR totals, and submit verified book reviews.
        </p>
        <button
          type="button"
          onClick={signInWithGoogle}
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#1C4532] hover:bg-[#143325] rounded-sm cursor-pointer"
        >
          Sign In with Google
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-8 pb-16 space-y-8">
      <div className="flex items-end justify-between border-b border-[#DFD8CC] pb-5">
        <div>
          <h1 className="font-display text-3xl text-[#191815]">My Orders</h1>
          <p className="text-sm text-[#524E48] mt-1">
            Cash on Delivery orders tracked per bookstore shipment.
          </p>
        </div>
        <button
          type="button"
          onClick={loadOrders}
          className="px-3.5 py-2 text-xs font-medium text-[#191815] bg-white border border-[#DFD8CC] hover:bg-[#F2EDE4] rounded-sm cursor-pointer"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="p-4 bg-[#FEF2F2] border border-[#7C2D28]/30 text-xs text-[#7C2D28] rounded-sm">
          {error}
        </div>
      )}

      {reviewDraft && (
        <form
          onSubmit={handleReviewSubmit}
          className="border border-[#1C4532] bg-white rounded-sm p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg text-[#191815]">
              Review: {reviewDraft.title}
            </h3>
            <button
              type="button"
              onClick={() => setReviewDraft(null)}
              className="text-xs text-[#7A746B] hover:text-[#191815] cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setReviewDraft({ ...reviewDraft, rating: num })}
                className={`p-1 cursor-pointer ${
                  num <= reviewDraft.rating
                    ? 'text-[#9A5B13]'
                    : 'text-[#DFD8CC]'
                }`}
              >
                <Star className="w-5 h-5 fill-current" />
              </button>
            ))}
          </div>
          <textarea
            rows={3}
            value={reviewDraft.comment}
            onChange={(e) =>
              setReviewDraft({ ...reviewDraft, comment: e.target.value })
            }
            placeholder="Share edition quality, packaging, or condition accuracy..."
            className="w-full px-3 py-2 text-sm border border-[#DFD8CC] rounded-sm focus:outline-none focus:border-[#1C4532]"
          />
          <button
            type="submit"
            disabled={reviewSaving}
            className="px-4 py-2 text-xs font-medium text-white bg-[#1C4532] rounded-sm cursor-pointer"
          >
            {reviewSaving ? 'Publishing...' : 'Publish Verified Review'}
          </button>
        </form>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-40 bg-white border border-[#DFD8CC] rounded-sm animate-pulse"
            />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="p-12 border border-[#DFD8CC] bg-white rounded-sm text-center space-y-3">
          <Package className="w-8 h-8 text-[#7A746B] mx-auto" />
          <h2 className="font-display text-xl text-[#191815]">
            No orders placed yet
          </h2>
          <p className="text-sm text-[#524E48]">
            Explore second-hand and academic books to place your first Cash on
            Delivery order.
          </p>
          <button
            type="button"
            onClick={onBrowseCatalog}
            className="px-4 py-2 text-xs font-medium text-white bg-[#1C4532] rounded-sm cursor-pointer"
          >
            Browse Books
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => (
            <div
              key={order.id}
              className="border border-[#DFD8CC] bg-white rounded-sm overflow-hidden"
            >
              <div className="px-6 py-4 bg-[#F2EDE4] border-b border-[#DFD8CC] flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="font-mono font-semibold text-[#191815]">
                    {order.orderNumber}
                  </span>
                  <span className="text-[#524E48]">
                    Placed {formatShortDate(order.createdAt)}
                  </span>
                  <span className="text-[#524E48]">
                    {order.shippingName} · {order.shippingCity}
                  </span>
                </div>
                <span className="font-mono font-semibold tabular-nums text-[#191815]">
                  Total COD: {formatPrice(order.totalCents)}
                </span>
              </div>

              <div className="divide-y divide-[#DFD8CC]">
                {order.subOrders.map((sub) => (
                  <div key={sub.id} className="p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono text-[#524E48]">
                            {sub.subOrderNumber}
                          </span>
                          <span aria-hidden="true" className="text-[#DFD8CC]">
                            ·
                          </span>
                          <span className="font-semibold text-[#191815]">
                            {sub.storeName} ({sub.sellerCity})
                          </span>
                        </div>
                        <p className="text-xs text-[#7A746B]">
                          {sub.trackingNote || 'Processing shipment.'}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 text-xs">
                        <span
                          className={`font-semibold ${
                            sub.fulfillmentStatus === 'delivered'
                              ? 'text-[#1C4532]'
                              : sub.fulfillmentStatus === 'cancelled'
                                ? 'text-[#7C2D28]'
                                : 'text-[#191815]'
                          }`}
                        >
                          {formatFulfillmentStatus(sub.fulfillmentStatus)}
                        </span>
                        <span aria-hidden="true" className="text-[#DFD8CC]">
                          /
                        </span>
                        <span className="text-[#524E48]">
                          {formatCodStatus(sub.codStatus)}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-[#DFD8CC]/60">
                      {sub.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-3 text-sm"
                        >
                          <div>
                            <span className="font-medium text-[#191815]">
                              {item.quantity}x {item.titleSnapshot}
                            </span>
                            <span className="text-xs text-[#7A746B] ml-2">
                              {formatCondition(item.conditionSnapshot)}
                            </span>
                          </div>
                          <div className="flex items-center gap-4">
                            {sub.fulfillmentStatus === 'delivered' &&
                              !item.reviewed && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setReviewDraft({
                                      subOrderId: sub.id,
                                      bookId: item.bookId,
                                      title: item.titleSnapshot,
                                      rating: 5,
                                      comment: '',
                                    })
                                  }
                                  className="text-xs font-semibold text-[#1C4532] hover:underline cursor-pointer"
                                >
                                  Write Verified Review
                                </button>
                              )}
                            {item.reviewed && (
                              <span className="text-xs text-[#7A746B]">
                                Reviewed
                              </span>
                            )}
                            <span className="font-mono tabular-nums text-[#191815]">
                              {formatPrice(item.unitPriceCents * item.quantity)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
