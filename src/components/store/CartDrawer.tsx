"use client";

import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "@/components/providers/CartProvider";
import { formatINR, optimizeMediaUrl } from "@/lib/utils";

export function CartDrawer() {
  const {
    items,
    isOpen,
    subtotal,
    totalItems,
    closeCart,
    updateQuantity,
    removeItem,
  } = useCart();

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex justify-end bg-[#1a1917]/45 backdrop-blur-xs"
      onClick={closeCart}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col bg-[#faf8f5] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#e6e0d6] bg-white px-6 py-5">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#1a1917]" />
            <h2 className="font-display text-2xl font-semibold text-[#1a1917]">
              Your Bag
            </h2>
            <span className="rounded-full bg-[#f1ece4] px-2.5 py-0.5 text-xs font-semibold text-[#6e6a63]">
              {totalItems}
            </span>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#6e6a63] transition hover:bg-[#f1ece4] hover:text-[#1a1917]"
            aria-label="Close bag"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#efeae1] text-[#9f5236]">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <p className="font-display text-2xl font-medium text-[#1a1917]">
                Your bag is empty
              </p>
              <p className="mt-1.5 max-w-xs text-sm text-[#6e6a63]">
                Discover breathable handloom essentials and add your favourites.
              </p>
              <button
                type="button"
                onClick={closeCart}
                className="mt-6 rounded-full bg-[#1a1917] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#9f5236]"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li
                  key={item.product_id}
                  className="flex gap-4 rounded-2xl border border-[#e6e0d6] bg-white p-3.5"
                >
                  <Link
                    href={`/product/${item.slug}`}
                    onClick={closeCart}
                    className="h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-[#f1ece4]"
                  >
                    {item.image_url ? (
                      <img
                        src={optimizeMediaUrl(item.image_url, { width: 240 })}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-[#9c9589]">
                        No img
                      </div>
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/product/${item.slug}`}
                        onClick={closeCart}
                        className="line-clamp-2 text-sm font-semibold text-[#1a1917] hover:text-[#9f5236]"
                      >
                        {item.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item.product_id)}
                        className="text-[#a8a196] transition hover:text-red-600"
                        aria-label={`Remove ${item.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-[#e6e0d6] bg-[#faf8f5]">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.product_id, item.quantity - 1)
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-full text-[#1a1917] hover:bg-[#ece6dc]"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[26px] text-center text-xs font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.product_id, item.quantity + 1)
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-full text-[#1a1917] hover:bg-[#ece6dc]"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-[#1a1917]">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#e6e0d6] bg-white px-6 py-5">
            <div className="mb-1 flex items-center justify-between text-sm">
              <span className="text-[#6e6a63]">Subtotal</span>
              <span className="text-lg font-bold text-[#1a1917]">
                {formatINR(subtotal)}
              </span>
            </div>
            <p className="mb-4 text-xs text-[#6e6a63]">
              Complimentary pan-India shipping included on all orders.
            </p>
            <Link
              href="/checkout"
              onClick={closeCart}
              className="flex w-full items-center justify-center rounded-full bg-[#1a1917] py-3.5 text-sm font-semibold text-white transition hover:bg-[#9f5236]"
            >
              Proceed to Checkout
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
