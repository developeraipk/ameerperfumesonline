"use client";

import Link from "next/link";
import Image from "next/image";
import { useCartStore } from "@/stores/cart-store";
import { Plus, Minus, Trash2, ShoppingBag } from "lucide-react";
import { useSyncExternalStore } from "react";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary-url";

function useIsMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}

function formatCartPrice(amount: number): string {
  const formatted = new Intl.NumberFormat("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `Rs.${formatted}`;
}

export default function CartPage() {
  const { items, updateQuantity, removeItem, getSubtotal } = useCartStore();
  const isMounted = useIsMounted();

  if (!isMounted) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 text-center font-sans">
        <p className="text-xs text-neutral-400 uppercase tracking-widest">Loading Bag...</p>
      </div>
    );
  }

  const subtotal = getSubtotal();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 font-sans text-neutral-900 dark:text-neutral-100">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-6">
        <h1 className="text-2xl sm:text-3xl font-normal tracking-tight text-neutral-900 dark:text-neutral-100">
          Your cart
        </h1>
        <Link
          href="/shop"
          className="text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 underline underline-offset-4 transition"
        >
          Continue shopping
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-16 text-center max-w-md mx-auto rounded-xl">
          <div className="h-16 w-16 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-400 mx-auto mb-4">
            <ShoppingBag className="h-7 w-7 stroke-1 text-neutral-500" />
          </div>
          <h2 className="text-lg font-medium text-neutral-900 dark:text-neutral-100">
            Your cart is empty
          </h2>
          <p className="text-xs text-neutral-500 mt-2 leading-relaxed">
            Discover our artisanal collection of Extrait de Parfum and handcrafted essences.
          </p>
          <Link
            href="/shop"
            className="inline-flex mt-6 px-6 py-2.5 rounded-full bg-neutral-900 hover:bg-black text-white text-xs font-medium transition shadow-xs"
          >
            Explore Fragrances
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Column Header */}
          <div className="flex items-center justify-between text-[11px] font-medium tracking-wider text-neutral-400 uppercase pb-3 border-b border-neutral-200 dark:border-neutral-800">
            <span>PRODUCT</span>
            <span>TOTAL</span>
          </div>

          {/* Items List */}
          <div className="divide-y divide-neutral-200/80 dark:divide-neutral-800">
            {items.map((item) => (
              <div key={item.variantId} className="py-6 flex gap-5 sm:gap-6 items-start">
                {/* Thumbnail */}
                <div className="relative w-24 h-28 sm:w-28 sm:h-32 bg-[#f5f5f5] dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 overflow-hidden shrink-0">
                  {item.image ? (
                    <Image
                      src={optimizeCloudinaryUrl(item.image, 280)}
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

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-sm sm:text-base font-normal text-neutral-900 dark:text-neutral-100 leading-snug">
                        {item.name}
                      </h3>
                      <p className="text-xs text-neutral-500 mt-1">
                        {formatCartPrice(item.price)}
                        {item.size ? ` · ${item.size}` : ""}
                      </p>
                    </div>
                    <span className="text-sm sm:text-base font-normal text-neutral-900 dark:text-neutral-100 shrink-0">
                      {formatCartPrice(item.price * item.quantity)}
                    </span>
                  </div>

                  {/* Quantity Stepper & Remove */}
                  <div className="flex items-center gap-3 mt-4">
                    <div className="inline-flex items-center justify-between border border-neutral-800 dark:border-neutral-600 rounded-xs w-32 h-10 px-3 bg-white dark:bg-neutral-900">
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
            ))}
          </div>

          {/* Footer / Estimated Total */}
          <div className="border-t border-neutral-200 dark:border-neutral-800 pt-6 space-y-4">
            <div className="flex flex-col sm:items-end space-y-3">
              <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto">
                <span className="text-base font-normal text-neutral-900 dark:text-neutral-100">
                  Estimated total
                </span>
                <span className="text-base font-semibold text-neutral-900 dark:text-neutral-100 tracking-tight">
                  {formatCartPrice(subtotal)} PKR
                </span>
              </div>

              <p className="text-xs text-neutral-500 text-left sm:text-right">
                Taxes, discounts and{" "}
                <Link href="/shipping-and-returns" className="underline hover:text-neutral-900 dark:hover:text-neutral-200 transition">
                  shipping
                </Link>{" "}
                calculated at checkout.
              </p>

              <div className="w-full sm:w-80 pt-2">
                <Link
                  href="/checkout"
                  className="w-full h-12 bg-[#121212] hover:bg-black text-white dark:bg-white dark:text-black dark:hover:bg-neutral-100 text-sm font-medium rounded-full flex items-center justify-center transition shadow-xs cursor-pointer"
                >
                  Check out
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
