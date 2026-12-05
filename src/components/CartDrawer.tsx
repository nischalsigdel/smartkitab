import { ArrowRight, Minus, Plus, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext.tsx';
import { formatCondition, formatPrice } from '../lib/format.ts';
import { BookCover } from './BookCover.tsx';

interface CartDrawerProps {
  onCheckout: () => void;
}

export function CartDrawer({ onCheckout }: CartDrawerProps) {
  const {
    items,
    drawerOpen,
    setDrawerOpen,
    updateQuantity,
    removeItem,
    sellerGroups,
    subtotalCents,
    shippingTotalCents,
    grandTotalCents,
    freeThresholdCents,
  } = useCart();

  if (!drawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#191815]/40"
        onClick={() => setDrawerOpen(false)}
      />

      <aside className="relative z-10 w-full max-w-md bg-[#FBF9F5] h-full border-l border-[#DFD8CC] flex flex-col">
        <div className="px-6 py-5 border-b border-[#DFD8CC] flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl text-[#191815]">Your Cart</h2>
            <p className="text-xs text-[#7A746B] mt-0.5">
              Cash on Delivery across Nepal · Free over{' '}
              {formatPrice(freeThresholdCents)} per store
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="p-2 text-[#524E48] hover:text-[#191815] rounded-sm hover:bg-[#F2EDE4] cursor-pointer"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <p className="font-display text-lg text-[#191815]">
                Your cart is currently empty
              </p>
              <p className="text-sm text-[#524E48] max-w-xs mx-auto">
                Browse affordable second-hand and academic editions to add books
                to your order.
              </p>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="mt-2 px-4 py-2 text-xs font-medium text-white bg-[#1C4532] hover:bg-[#143325] rounded-sm cursor-pointer"
              >
                Browse Books
              </button>
            </div>
          ) : (
            sellerGroups.map((group) => (
              <div
                key={group.sellerId}
                className="border border-[#DFD8CC] bg-white rounded-sm overflow-hidden"
              >
                <div className="px-4 py-2.5 bg-[#F2EDE4] border-b border-[#DFD8CC] flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#191815]">
                    {group.storeName}
                  </span>
                  <span className="font-mono tabular-nums text-[#524E48]">
                    {group.shippingCents === 0
                      ? 'Free Delivery'
                      : `Delivery ${formatPrice(group.shippingCents)}`}
                  </span>
                </div>

                <div className="divide-y divide-[#DFD8CC]">
                  {group.items.map((item) => (
                    <div key={item.listingId} className="p-4 flex gap-3.5">
                      <div className="w-14 shrink-0">
                        <BookCover
                          title={item.title}
                          author={item.author}
                          coverUrl={item.coverUrl}
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-medium text-[#191815] leading-snug truncate">
                          {item.title}
                        </h3>
                        <p className="text-xs text-[#7A746B] mt-0.5 truncate">
                          {formatCondition(item.condition)} · {item.stockQty} in
                          stock
                        </p>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center border border-[#DFD8CC] rounded-sm">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.listingId, item.quantity - 1)
                              }
                              className="p-1.5 text-[#524E48] hover:text-[#191815] cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-mono tabular-nums text-[#191815]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.listingId, item.quantity + 1)
                              }
                              disabled={item.quantity >= item.stockQty}
                              className="p-1.5 text-[#524E48] hover:text-[#191815] disabled:opacity-40 cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="text-sm font-mono font-semibold tabular-nums text-[#191815]">
                              {formatPrice(item.priceCents * item.quantity)}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeItem(item.listingId)}
                              className="text-[#7A746B] hover:text-[#7C2D28] cursor-pointer"
                              aria-label="Remove item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-6 border-t border-[#DFD8CC] bg-white space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[#524E48]">
              <span>Books Subtotal</span>
              <span className="font-mono tabular-nums">
                {formatPrice(subtotalCents)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-[#524E48]">
              <span>
                Delivery ({sellerGroups.length}{' '}
                {sellerGroups.length === 1 ? 'shipment' : 'shipments'})
              </span>
              <span className="font-mono tabular-nums">
                {shippingTotalCents === 0
                  ? 'Free'
                  : formatPrice(shippingTotalCents)}
              </span>
            </div>
            <div className="pt-2 border-t border-[#DFD8CC] flex items-center justify-between text-sm font-semibold text-[#191815]">
              <span>Total Payable (COD)</span>
              <span className="font-mono text-base tabular-nums">
                {formatPrice(grandTotalCents)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                onCheckout();
              }}
              className="w-full mt-2 py-3 px-4 bg-[#1C4532] hover:bg-[#143325] text-white text-sm font-medium rounded-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
