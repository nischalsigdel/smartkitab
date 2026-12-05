import React, { useState } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { apiFetch } from '../lib/api.ts';
import { formatCondition, formatPrice } from '../lib/format.ts';
import { inputClassName } from '../components/ui/Primitives.tsx';

interface CheckoutViewProps {
  onBack: () => void;
  onOrderSuccess: () => void;
}

export function CheckoutView({ onBack, onOrderSuccess }: CheckoutViewProps) {
  const { dbUser, signInWithGoogle, getFreshToken } = useAuth();
  const {
    items,
    sellerGroups,
    subtotalCents,
    shippingTotalCents,
    grandTotalCents,
    clearCart,
  } = useCart();

  const [shippingName, setShippingName] = useState(dbUser?.fullName || '');
  const [shippingPhone, setShippingPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingCity, setShippingCity] = useState('Kathmandu');
  const [shippingPostalCode, setShippingPostalCode] = useState('44600');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!dbUser) {
      await signInWithGoogle();
      return;
    }

    setSubmitting(true);
    try {
      const token = await getFreshToken();
      await apiFetch('/api/orders/cod', {
        method: 'POST',
        token,
        body: {
          shippingName,
          shippingPhone,
          shippingAddress,
          shippingCity,
          shippingPostalCode,
          items: items.map((i) => ({
            listingId: i.listingId,
            quantity: i.quantity,
          })),
        },
      });
      clearCart();
      onOrderSuccess();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to complete COD order.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl text-[#191815]">
          Your cart is empty
        </h1>
        <p className="text-sm text-[#524E48]">
          Add new or used books to your cart before checking out.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 text-xs font-medium text-white bg-[#1C4532] rounded-sm cursor-pointer"
        >
          Browse Books
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1180px] mx-auto px-4 sm:px-6 py-8 pb-16 space-y-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#524E48] hover:text-[#191815] cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Catalogue</span>
      </button>

      <div>
        <h1 className="font-display text-3xl text-[#191815]">
          Cash on Delivery Checkout
        </h1>
        <p className="text-sm text-[#524E48] mt-1">
          Orders from multiple partner bookstores split automatically into
          separate deliveries.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 border border-[#DFD8CC] bg-white rounded-sm p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#DFD8CC] pb-4">
            <h2 className="font-display text-xl text-[#191815]">
              Delivery Address
            </h2>
            <span className="text-xs text-[#1C4532] font-medium inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              Pay NPR on Delivery
            </span>
          </div>

          {!dbUser && (
            <div className="p-4 bg-[#F2EDE4] border border-[#DFD8CC] rounded-sm flex items-center justify-between gap-4">
              <p className="text-xs text-[#524E48]">
                Sign in with Google to verify your buyer account and track your
                delivery.
              </p>
              <button
                type="button"
                onClick={signInWithGoogle}
                className="px-3.5 py-2 text-xs font-medium text-white bg-[#1C4532] rounded-sm whitespace-nowrap cursor-pointer"
              >
                Sign In
              </button>
            </div>
          )}

          {error && (
            <div className="p-3.5 bg-[#FEF2F2] border border-[#7C2D28]/30 text-xs text-[#7C2D28] rounded-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
              <span>Full Name</span>
              <input
                type="text"
                required
                value={shippingName}
                onChange={(e) => setShippingName(e.target.value)}
                placeholder="Sita Gurung"
                className={inputClassName}
              />
            </label>

            <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
              <span>Mobile Number (Nepal)</span>
              <input
                type="tel"
                required
                value={shippingPhone}
                onChange={(e) => setShippingPhone(e.target.value)}
                placeholder="+977 98410 00000"
                className={inputClassName}
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
            <span>Tole / Street Address &amp; Landmark</span>
            <input
              type="text"
              required
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="Pulchowk Campus Road, Near Bus Stop"
              className={inputClassName}
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
              <span>City / Municipality</span>
              <input
                type="text"
                required
                value={shippingCity}
                onChange={(e) => setShippingCity(e.target.value)}
                placeholder="Lalitpur"
                className={inputClassName}
              />
            </label>

            <label className="block space-y-1.5 text-xs font-medium text-[#191815]">
              <span>Postal Code</span>
              <input
                type="text"
                required
                value={shippingPostalCode}
                onChange={(e) => setShippingPostalCode(e.target.value)}
                placeholder="44700"
                className={inputClassName}
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-5 text-sm font-medium text-white bg-[#1C4532] hover:bg-[#143325] disabled:opacity-60 rounded-sm transition-colors cursor-pointer"
          >
            {submitting
              ? 'Confirming COD Order...'
              : dbUser
                ? `Confirm COD Order (${formatPrice(grandTotalCents)})`
                : 'Sign In to Place COD Order'}
          </button>
        </form>

        <div className="lg:col-span-5 border border-[#DFD8CC] bg-white rounded-sm p-6 space-y-5">
          <h2 className="font-display text-xl text-[#191815] border-b border-[#DFD8CC] pb-3">
            Order Summary ({sellerGroups.length}{' '}
            {sellerGroups.length === 1 ? 'Shipment' : 'Shipments'})
          </h2>

          <div className="space-y-4">
            {sellerGroups.map((group, idx) => (
              <div
                key={group.sellerId}
                className="p-3.5 bg-[#FBF9F5] border border-[#DFD8CC] rounded-sm space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-[#191815]">
                  <span>
                    Shipment {idx + 1} · {group.storeName}
                  </span>
                  <span className="font-mono tabular-nums text-[#524E48]">
                    {group.shippingCents === 0
                      ? 'Free Delivery'
                      : `+${formatPrice(group.shippingCents)}`}
                  </span>
                </div>
                <div className="space-y-1.5 text-xs text-[#524E48]">
                  {group.items.map((item) => (
                    <div
                      key={item.listingId}
                      className="flex items-start justify-between gap-3"
                    >
                      <span className="leading-snug">
                        {item.quantity}x {item.title} (
                        {formatCondition(item.condition)})
                      </span>
                      <span className="font-mono tabular-nums text-[#191815] shrink-0">
                        {formatPrice(item.priceCents * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-[#DFD8CC] space-y-2 text-xs text-[#524E48]">
            <div className="flex justify-between">
              <span>Books Subtotal</span>
              <span className="font-mono tabular-nums">
                {formatPrice(subtotalCents)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Delivery Fee</span>
              <span className="font-mono tabular-nums">
                {shippingTotalCents === 0
                  ? 'Free'
                  : formatPrice(shippingTotalCents)}
              </span>
            </div>
            <div className="pt-2 border-t border-[#DFD8CC] flex justify-between text-sm font-semibold text-[#191815]">
              <span>Cash Due on Delivery</span>
              <span className="font-mono text-base tabular-nums">
                {formatPrice(grandTotalCents)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
