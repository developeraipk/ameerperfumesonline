"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { X, Heart, ShoppingBag, Trash2 } from "lucide-react";
import { useUiStore } from "@/stores/ui-store";
import { useWishlistStore, WishlistItem } from "@/stores/wishlist-store";
import { useCartStore } from "@/stores/cart-store";
import { toast } from "sonner";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary-url";

function useIsMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}

function formatWishlistPrice(amount: number): string {
  const formatted = new Intl.NumberFormat("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `Rs.${formatted}`;
}

export function WishlistDrawer() {
  const isMounted = useIsMounted();
  const { isWishlistOpen, closeWishlist, openCart } = useUiStore();
  const { items, removeItem, clearWishlist } = useWishlistStore();
  const addItem = useCartStore((state) => state.addItem);

  // Close on ESC and lock body scroll
  useEffect(() => {
    if (isWishlistOpen) {
      document.body.style.overflow = "hidden";
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") closeWishlist();
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        document.body.style.overflow = "unset";
        window.removeEventListener("keydown", handleKeyDown);
      };
    }
  }, [isWishlistOpen, closeWishlist]);

  if (!isMounted || !isWishlistOpen) return null;

  const handleAddToCart = (item: WishlistItem) => {
    if (!item.variantId) {
      closeWishlist();
      return;
    }

    addItem(
      {
        variantId: item.variantId,
        productId: item.productId,
        name: item.name,
        size: item.size || "Standard Flacon",
        sku: item.sku || `SKU-${item.productId.slice(0, 8)}`,
        price: item.price,
        image: item.image,
        maxStock: item.maxStock || 50,
      },
      1
    );

    toast.success("Added to Bag", {
      description: `${item.name} placed in your shopping bag.`,
    });

    closeWishlist();
    openCart();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden font-sans">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity duration-300"
        onClick={closeWishlist}
      />

      <div className="fixed inset-y-0 right-0 flex max-w-full pl-0 sm:pl-10">
        <div className="w-screen max-w-[420px] bg-white dark:bg-neutral-900 border-l border-neutral-200 dark:border-neutral-800 flex flex-col shadow-2xl text-neutral-900 dark:text-neutral-100 animate-in slide-in-from-right duration-300">
          {/* Header */}
          <div className="px-4 sm:px-6 pt-5 sm:pt-6 pb-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-normal tracking-tight text-neutral-900 dark:text-neutral-100">
                  Your wishlist
                </h2>
                {items.length > 0 && (
                  <span className="text-xs text-neutral-400 font-normal">
                    ({items.length})
                  </span>
                )}
              </div>
              <button
                onClick={closeWishlist}
                className="p-1 text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white transition-colors cursor-pointer"
                aria-label="Close wishlist"
              >
                <X className="h-5 w-5 stroke-[1.5]" />
              </button>
            </div>

            {/* Column Labels */}
            {items.length > 0 && (
              <div className="flex items-center justify-between text-[11px] font-medium tracking-wider text-neutral-400 uppercase pt-4 pb-2 border-b border-neutral-200/80 dark:border-neutral-800">
                <span>SAVED PRODUCT</span>
                <button
                  onClick={() => {
                    if (confirm("Are you sure you want to clear your saved items?")) {
                      clearWishlist();
                      toast.info("Wishlist cleared.");
                    }
                  }}
                  className="text-neutral-400 hover:text-red-500 transition-colors uppercase text-[10px] tracking-wider cursor-pointer"
                >
                  Clear all
                </button>
              </div>
            )}
          </div>

          {/* Items List */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 divide-y divide-neutral-200/70 dark:divide-neutral-800">
            {items.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-16">
                <div className="h-16 w-16 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-400 mb-4">
                  <Heart className="h-7 w-7 stroke-1 text-neutral-400" />
                </div>
                <h3 className="text-lg font-medium text-neutral-900 dark:text-neutral-100">
                  Your wishlist is empty
                </h3>
                <p className="text-xs text-neutral-500 max-w-xs mt-1.5 leading-relaxed">
                  Click the heart icon on any fragrance to save it for easy access later.
                </p>
                <Link
                  href="/shop"
                  onClick={closeWishlist}
                  className="mt-6 px-6 py-2.5 rounded-full bg-neutral-900 hover:bg-black text-white text-xs font-medium transition shadow-xs"
                >
                  Explore fragrances
                </Link>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.productId} className="py-5 flex gap-4 items-start">
                  {/* Flacon Thumbnail */}
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={closeWishlist}
                    className="relative w-20 h-24 sm:w-22 sm:h-26 bg-[#f5f5f5] dark:bg-neutral-800 shrink-0 border border-neutral-200/80 dark:border-neutral-700/80 overflow-hidden block"
                  >
                    <Image
                      src={optimizeCloudinaryUrl(item.image, 240)}
                      alt={item.name}
                      fill
                      className="object-cover"
                    />
                  </Link>

                  {/* Details & Actions */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between h-full">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={closeWishlist}
                          className="text-sm font-normal text-neutral-900 dark:text-neutral-100 leading-snug line-clamp-1 hover:underline"
                        >
                          {item.name}
                        </Link>
                        <span className="text-sm font-normal text-neutral-900 dark:text-neutral-100 shrink-0">
                          {formatWishlistPrice(item.price)}
                        </span>
                      </div>

                      <p className="text-xs text-neutral-500 mt-0.5">
                        Extrait de Parfum
                        {item.size ? ` · ${item.size}` : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 mt-3.5">
                      <button
                        onClick={() => handleAddToCart(item)}
                        className="flex-1 h-9 bg-neutral-900 hover:bg-black text-white dark:bg-white dark:text-black dark:hover:bg-neutral-100 text-xs font-medium rounded-full flex items-center justify-center gap-1.5 transition cursor-pointer shadow-xs"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Add to bag</span>
                      </button>

                      <button
                        onClick={() => {
                          removeItem(item.productId);
                          toast.info("Removed from favorites", {
                            description: `${item.name} removed from your saved list.`,
                          });
                        }}
                        className="w-9 h-9 rounded-full border border-neutral-200 dark:border-neutral-700 flex items-center justify-center text-neutral-500 hover:text-red-600 transition-colors cursor-pointer"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4 stroke-[1.5]" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {items.length > 0 && (
            <div className="border-t border-neutral-200 dark:border-neutral-800 p-4 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] bg-white dark:bg-neutral-900 space-y-2">
              <Link
                href="/wishlist"
                onClick={closeWishlist}
                className="w-full h-11 border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-xs font-medium rounded-full flex items-center justify-center transition cursor-pointer"
              >
                View full wishlist page
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
