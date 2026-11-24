"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { X, Plus, Minus, Trash2, ShoppingBag, Truck } from "lucide-react";
import { useUiStore } from "@/stores/ui-store";
import { useCartStore } from "@/stores/cart-store";

function formatCartPrice(amount: number): string {
  const formatted = new Intl.NumberFormat("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `Rs.${formatted}`;
}

export function CartDrawer() {
  const { isCartOpen, closeCart } = useUiStore();
  const { items, updateQuantity, removeItem, getSubtotal } = useCartStore();

  const subtotal = getSubtotal();

  const [freeDeliveryInfo, setFreeDeliveryInfo] = useState<{
    isActive: boolean;
    label: string;
  }>({ isActive: false, label: "" });

  useEffect(() => {
    if (isCartOpen) {
      fetch("/api/settings/public")
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.data) {
            setFreeDeliveryInfo({
              isActive: Boolean(data.data.isNationwideFreeActive),
              label: data.data.nationwideFreeLabel || "Free Delivery All Over Pakistan",
            });
          }
        })
        .catch(() => {});
    }
  }, [isCartOpen]);

  // Prevent background scroll and support ESC key
  useEffect(() => {
    if (isCartOpen) {
      document.body.style.overflow = "hidden";
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") closeCart();
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        document.body.style.overflow = "unset";
        window.removeEventListener("keydown", handleKeyDown);
      };
    }
  }, [isCartOpen, closeCart]);

  if (!isCartOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden font-sans">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity duration-300"
        onClick={closeCart}
      />

      <div className="fixed inset-y-0 right-0 flex max-w-full pl-0 sm:pl-10">
        <div className="w-screen max-w-[420px] bg-white dark:bg-neutral-900 border-l border-neutral-200 dark:border-neutral-800 flex flex-col shadow-2xl text-neutral-900 dark:text-neutral-100 animate-in slide-in-from-right duration-300">
          {/* Header */}
          <div className="px-4 sm:px-6 pt-5 sm:pt-6 pb-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xl sm:text-2xl font-normal tracking-tight text-neutral-900 dark:text-neutral-100">
                Your cart
              </h2>
              <button
                onClick={closeCart}
                className="p-1 text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white transition-colors cursor-pointer"
                aria-label="Close cart"
              >
                <X className="h-5 w-5 stroke-[1.5]" />
              </button>
            </div>

            {/* Nationwide Free Delivery Notification Banner */}
            {freeDeliveryInfo.isActive && (
              <div className="mt-2.5 p-2.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/90 dark:bg-emerald-950/40 flex items-center gap-2 text-xs text-emerald-900 dark:text-emerald-200">
                <Truck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <div className="leading-tight">
                  <span className="font-bold block text-[11px] text-emerald-950 dark:text-emerald-100">
                    {freeDeliveryInfo.label}
                  </span>
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-300">
                    Complimentary courier delivery across all Pakistani cities on your order!
                  </span>
                </div>
              </div>
            )}

            {/* Column Labels */}
            {items.length > 0 && (
              <div className="flex items-center justify-between text-[11px] font-medium tracking-wider text-neutral-400 uppercase pt-4 pb-2 border-b border-neutral-200/80 dark:border-neutral-800">
                <span>PRODUCT</span>
                <span>TOTAL</span>
              </div>
            )}
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 divide-y divide-neutral-200/70 dark:divide-neutral-800">
            {items.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-16">
                <div className="h-16 w-16 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-400 mb-4">
                  <ShoppingBag className="h-7 w-7 stroke-1 text-neutral-500" />
                </div>
                <h3 className="text-lg font-medium text-neutral-900 dark:text-neutral-100">
                  Your cart is empty
                </h3>
                <p className="text-xs text-neutral-500 max-w-xs mt-1.5 leading-relaxed">
                  Discover our bespoke collection of artisanal fragrances crafted in Pakistan.
                </p>
                <Link
                  href="/shop"
                  onClick={closeCart}
                  className="mt-6 px-6 py-2.5 rounded-full bg-neutral-900 hover:bg-black text-white text-xs font-medium transition shadow-xs"
                >
                  Continue shopping
                </Link>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.variantId} className="py-5 flex gap-4 items-start">
                  {/* Flacon / Product Thumbnail */}
                  <div className="relative w-22 h-26 sm:w-24 sm:h-28 bg-[#f5f5f5] dark:bg-neutral-800 shrink-0 border border-neutral-200/80 dark:border-neutral-700/80 overflow-hidden">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-xs text-neutral-400">
                        Flacon
                      </div>
                    )}
                  </div>

                  {/* Product Details & Actions */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-normal text-neutral-900 dark:text-neutral-100 leading-snug line-clamp-2">
                        {item.name}
                      </h4>
                      <span className="text-sm font-normal text-neutral-900 dark:text-neutral-100 shrink-0">
                        {formatCartPrice(item.price * item.quantity)}
                      </span>
                    </div>

                    <p className="text-xs text-neutral-500 mt-1">
                      {formatCartPrice(item.price)}
                      {item.size ? ` · ${item.size}` : ""}
                    </p>

                    {/* Quantity Stepper & Trash Icon */}
                    <div className="flex items-center gap-3 mt-3.5">
                      <div className="inline-flex items-center justify-between border border-neutral-800 dark:border-neutral-600 rounded-xs w-28 h-9 px-2.5 bg-white dark:bg-neutral-900">
                        <button
                          onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                          className="p-1 text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white transition-colors cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3 w-3 stroke-[2]" />
                        </button>
                        <span className="text-xs font-medium text-neutral-900 dark:text-neutral-100 select-none">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                          disabled={item.quantity >= item.maxStock}
                          className="p-1 text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white transition-colors disabled:opacity-30 cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3 w-3 stroke-[2]" />
                        </button>
                      </div>

                      <button
                        onClick={() => removeItem(item.variantId)}
                        className="p-1 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors cursor-pointer"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-4 w-4 stroke-[1.5]" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer Subtotal & Checkout */}
          {items.length > 0 && (
            <div className="border-t border-neutral-200 dark:border-neutral-800 p-4 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] bg-white dark:bg-neutral-900 space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-base font-normal text-neutral-900 dark:text-neutral-100">
                  Estimated total
                </span>
                <span className="text-base font-semibold text-neutral-900 dark:text-neutral-100 tracking-tight">
                  {formatCartPrice(subtotal)} PKR
                </span>
              </div>

              <p className="text-xs text-neutral-500 leading-normal">
                Taxes, discounts and{" "}
                <Link
                  href="/shipping-and-returns"
                  onClick={closeCart}
                  className="underline hover:text-neutral-900 dark:hover:text-neutral-200 transition"
                >
                  shipping
                </Link>{" "}
                calculated at checkout.
              </p>

              <div className="pt-2">
                <Link
                  href="/checkout"
                  onClick={closeCart}
                  className="w-full h-12 bg-[#121212] hover:bg-black text-white dark:bg-white dark:text-black dark:hover:bg-neutral-100 text-sm font-medium rounded-full flex items-center justify-center transition shadow-xs cursor-pointer"
                >
                  Check out
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
