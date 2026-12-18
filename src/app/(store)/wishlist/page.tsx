"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { useWishlistStore, WishlistItem } from "@/stores/wishlist-store";
import { useCartStore } from "@/stores/cart-store";
import { useUiStore } from "@/stores/ui-store";
import { toast } from "sonner";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary-url";

function useIsMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}

function formatPrice(amount: number): string {
  const formatted = new Intl.NumberFormat("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `Rs.${formatted}`;
}

export default function WishlistPage() {
  const isMounted = useIsMounted();
  const { items, removeItem, clearWishlist } = useWishlistStore();
  const addItem = useCartStore((state) => state.addItem);
  const openCart = useUiStore((state) => state.openCart);

  if (!isMounted) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-24 text-center font-sans">
        <p className="text-xs text-neutral-400 uppercase tracking-widest">Loading Wishlist...</p>
      </div>
    );
  }

  const handleAddToCart = (item: WishlistItem) => {
    if (!item.variantId) {
      toast.info("Please view product details to select a size.");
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
    openCart();
  };

  const handleAddAllToCart = () => {
    let count = 0;
    items.forEach((item) => {
      if (item.variantId) {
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
        count++;
      }
    });

    if (count > 0) {
      toast.success("All Favorites Added", {
        description: `${count} items added to your shopping bag.`,
      });
      openCart();
    } else {
      toast.info("No items ready for instant transfer.");
    }
  };

  return (
    <div className="min-h-[70vh] bg-background py-10 sm:py-16 font-sans text-neutral-900 dark:text-neutral-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-neutral-200 dark:border-neutral-800">
          <div>
            <h1 className="text-2xl sm:text-3xl font-normal tracking-tight text-neutral-900 dark:text-neutral-100">
              Your wishlist
            </h1>
            <p className="text-xs text-neutral-500 mt-1">
              {items.length} {items.length === 1 ? "fragrance" : "fragrances"} saved in your browser
            </p>
          </div>

          {items.length > 0 && (
            <div className="flex items-center gap-3">
              <button
                onClick={handleAddAllToCart}
                className="h-10 px-5 bg-neutral-900 hover:bg-black text-white dark:bg-white dark:text-black dark:hover:bg-neutral-100 text-xs font-medium rounded-full flex items-center gap-2 transition cursor-pointer shadow-xs"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Add all to bag</span>
              </button>

              <button
                onClick={() => {
                  if (confirm("Are you sure you want to remove all saved items?")) {
                    clearWishlist();
                    toast.info("Wishlist cleared.");
                  }
                }}
                className="h-10 px-4 border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 text-xs font-medium rounded-full transition cursor-pointer"
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {/* Content */}
        {items.length === 0 ? (
          <div className="max-w-md mx-auto text-center py-16 space-y-4">
            <div className="w-16 h-16 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-400 mx-auto">
              <Heart className="h-7 w-7 stroke-1 text-neutral-400" />
            </div>
            <div>
              <h2 className="text-lg font-medium text-neutral-900 dark:text-neutral-100">
                Your wishlist is empty
              </h2>
              <p className="text-xs text-neutral-500 mt-1.5 leading-relaxed">
                As you explore our collection of luxury extraits, click the heart icon on any flacon to save your favorites.
              </p>
            </div>
            <div className="pt-2">
              <Link
                href="/shop"
                className="inline-flex px-6 py-2.5 rounded-full bg-neutral-900 hover:bg-black text-white text-xs font-medium transition shadow-xs"
              >
                Explore fragrances
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {items.map((item) => (
              <div
                key={item.productId}
                className="group relative flex flex-col bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 transition-all duration-300 hover:shadow-md"
              >
                {/* Image */}
                <div className="relative aspect-4/5 w-full rounded-lg overflow-hidden bg-[#f5f5f5] dark:bg-neutral-800 mb-3.5 border border-neutral-100 dark:border-neutral-800">
                  <Link href={`/products/${item.slug}`} className="block h-full w-full">
                    <Image
                      src={optimizeCloudinaryUrl(item.image, 640)}
                      alt={item.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover object-center group-hover:scale-104 transition-transform duration-500"
                    />
                  </Link>

                  {/* Remove Button on Card */}
                  <button
                    onClick={() => {
                      removeItem(item.productId);
                      toast.info("Removed from favorites", {
                        description: `${item.name} removed from your saved list.`,
                      });
                    }}
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 dark:bg-black/80 backdrop-blur-md flex items-center justify-center text-neutral-500 hover:text-red-600 transition-all shadow-xs cursor-pointer"
                    title="Remove from favorites"
                    aria-label="Remove from favorites"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Details */}
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-medium block">
                      Extrait de Parfum
                    </span>
                    <Link
                      href={`/products/${item.slug}`}
                      className="text-sm font-medium text-neutral-900 dark:text-neutral-100 hover:underline transition-colors line-clamp-1 block mt-0.5"
                    >
                      {item.name}
                    </Link>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                        {formatPrice(item.price)}
                      </span>
                      {item.compareAtPrice && item.compareAtPrice > item.price && (
                        <span className="text-xs text-neutral-400 line-through">
                          {formatPrice(item.compareAtPrice)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Add to Bag Button */}
                  <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800">
                    <button
                      onClick={() => handleAddToCart(item)}
                      className="w-full h-10 bg-neutral-900 hover:bg-black text-white dark:bg-white dark:text-black dark:hover:bg-neutral-100 text-xs font-medium rounded-full flex items-center justify-center gap-1.5 transition cursor-pointer shadow-xs"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Add to bag</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
