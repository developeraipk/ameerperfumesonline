"use client";

import { useState, useEffect } from "react";
import { useCartStore } from "@/stores/cart-store";
import { useUiStore } from "@/stores/ui-store";
import { useWishlistStore } from "@/stores/wishlist-store";
import { useIsMounted } from "@/hooks/use-is-mounted";
import { formatPKR } from "@/lib/format";
import { toast } from "sonner";
import {
  ShoppingBag,
  Heart,
  ShieldCheck,
  Truck,
  Banknote,
  Plus,
  Minus,
  Check,
} from "lucide-react";

export interface VariantData {
  id: string;
  sku: string;
  size: string;
  price: number | string | { toString(): string };
  compareAtPrice?: number | string | { toString(): string } | null;
  stockQuantity: number;
  isAvailable: boolean;
}

interface VariantSelectorProps {
  productId: string;
  productName: string;
  productSlug?: string;
  productImage?: string;
  variants: VariantData[];
}

export function VariantSelector({
  productId,
  productName,
  productSlug,
  productImage,
  variants,
}: VariantSelectorProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    variants[0]?.id || ""
  );
  const [quantity, setQuantity] = useState(1);

  const isMounted = useIsMounted();
  const toggleItem = useWishlistStore((state) => state.toggleItem);
  const isInWishlist = useWishlistStore((state) => state.isInWishlist);
  const isWishlisted = isMounted ? isInWishlist(productId) : false;

  const addItem = useCartStore((state) => state.addItem);
  const openCart = useUiStore((state) => state.openCart);

  const [freeDeliveryInfo, setFreeDeliveryInfo] = useState<{
    isActive: boolean;
    label: string;
  }>({ isActive: false, label: "" });

  useEffect(() => {
    fetch("/api/settings/public", { cache: "no-store" })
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
  }, []);

  const selectedVariant =
    variants.find((v) => v.id === selectedVariantId) || variants[0];

  if (!selectedVariant) return null;

  const currentPrice = Number(selectedVariant.price.toString());
  const compareAt = selectedVariant.compareAtPrice
    ? Number(selectedVariant.compareAtPrice.toString())
    : null;
  const inStock = selectedVariant.isAvailable !== false;
  const discountPercent =
    compareAt && compareAt > currentPrice
      ? Math.round(((compareAt - currentPrice) / compareAt) * 100)
      : null;

  const handleAddToCart = () => {
    if (!inStock) {
      toast.error("This flacon size is currently unavailable.");
      return;
    }

    addItem(
      {
        variantId: selectedVariant.id,
        productId,
        name: productName,
        size: selectedVariant.size,
        sku: selectedVariant.sku,
        price: currentPrice,
        image: productImage,
        maxStock: 99,
      },
      quantity
    );

    toast.success(`Added ${productName} (${selectedVariant.size}) to your bag.`);
    openCart();
  };

  const handleToggleWishlist = () => {
    const wasAdded = toggleItem({
      productId,
      name: productName,
      slug: productSlug || productId,
      price: currentPrice,
      compareAtPrice: compareAt,
      image: productImage || "",
      variantId: selectedVariant.id,
      size: selectedVariant.size,
      sku: selectedVariant.sku,
      maxStock: 99,
      addedAt: Date.now(),
    });

    if (wasAdded) {
      toast.success("Saved to Favorites", {
        description: `${productName} (${selectedVariant.size}) saved to your wishlist.`,
      });
    } else {
      toast.info("Removed from Favorites", {
        description: `${productName} removed from your wishlist.`,
      });
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 1. PRICE & SAVINGS BANNER */}
      <div className="space-y-1.5 pb-4 border-b border-border/80">
        <div className="flex items-baseline gap-3 flex-wrap">
          <span className="font-cinzel text-3xl sm:text-4xl font-bold text-foreground tracking-tight">
            {formatPKR(currentPrice)}
          </span>

          {compareAt && compareAt > currentPrice && (
            <>
              <span className="text-base sm:text-lg text-muted line-through font-normal">
                {formatPKR(compareAt)}
              </span>
              {discountPercent && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                  Save {discountPercent}%
                </span>
              )}
            </>
          )}
        </div>

        <p className="text-xs text-muted-foreground font-normal">
          {freeDeliveryInfo.isActive ? (
            <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
              Tax included · {freeDeliveryInfo.label} (Rs. 0 Delivery on all orders)
            </span>
          ) : (
            "Tax included · Reliable express courier delivery nationwide across Pakistan"
          )}
        </p>
      </div>

      {/* 2. BOTTLE SIZE SELECTOR (Clean, Balanced 3-Column Grid) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold uppercase tracking-[0.16em] text-[11px] text-foreground">
            Select Flacon Size
          </span>
          <span className="text-xs text-muted-foreground">
            Selected: <strong className="text-gold-dark dark:text-gold font-semibold">{selectedVariant.size}</strong>
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {variants.map((v) => {
            const isSelected = v.id === selectedVariant.id;
            const available = v.isAvailable !== false;
            const vPrice = Number(v.price.toString());

            return (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  setSelectedVariantId(v.id);
                  setQuantity(1);
                }}
                disabled={!available}
                className={`relative p-3 sm:p-3.5 rounded-2xl border text-center transition-all duration-300 cursor-pointer ${
                  isSelected
                    ? "border-gold ring-1 ring-gold/50 bg-gold/10 dark:bg-gold/15 text-foreground shadow-xs scale-[1.01]"
                    : available
                    ? "border-border/80 bg-surface hover:border-gold/50 hover:bg-surface-warm/40 text-foreground"
                    : "border-border/40 bg-surface-warm/40 text-muted/50 cursor-not-allowed line-through"
                }`}
              >
                {/* Active Checkmark Pill */}
                {isSelected && (
                  <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-gold text-charcoal flex items-center justify-center shadow-xs">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                )}

                <div className="font-cinzel text-sm sm:text-base font-bold tracking-wide">
                  {v.size}
                </div>
                <div
                  className={`text-[11px] sm:text-xs mt-0.5 font-semibold ${
                    isSelected
                      ? "text-gold-dark dark:text-gold"
                      : "text-muted-foreground"
                  }`}
                >
                  {formatPKR(vPrice)}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. AVAILABILITY STATUS BEACON */}
      <div className="flex items-center gap-2 text-xs">
        {inStock ? (
          <>
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-muted-foreground text-xs font-medium">
              In Stock &middot; Hand-sealed & dispatched within 24 hours across Pakistan
            </span>
          </>
        ) : (
          <>
            <span className="h-2 w-2 rounded-full bg-destructive inline-block" />
            <span className="text-destructive font-semibold text-xs">
              Currently Unavailable
            </span>
          </>
        )}
      </div>

      {/* 4. QUANTITY STEPPER & ACTION BUTTONS */}
      <div className="pt-1">
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Rounded Pill Stepper */}
          <div className="inline-flex items-center border border-border h-12 rounded-full bg-surface px-2 shrink-0 shadow-2xs">
            <button
              type="button"
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              disabled={quantity <= 1 || !inStock}
              className="w-7 h-7 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-surface-warm transition disabled:opacity-30 cursor-pointer"
              aria-label="Decrease quantity"
            >
              <Minus className="h-3.5 w-3.5 stroke-[2]" />
            </button>
            <span className="w-8 text-center text-xs font-bold text-foreground select-none">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity(quantity + 1)}
              disabled={!inStock}
              className="w-7 h-7 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-surface-warm transition disabled:opacity-30 cursor-pointer"
              aria-label="Increase quantity"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2]" />
            </button>
          </div>

          {/* Primary Add to Bag Button */}
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!inStock}
            className="flex-1 h-12 rounded-full bg-charcoal dark:bg-gold text-white dark:text-charcoal hover:bg-gold dark:hover:bg-gold-light hover:text-charcoal font-bold text-xs uppercase tracking-[0.12em] sm:tracking-[0.14em] flex items-center justify-center gap-2 px-3 shadow-md active:scale-[0.98] transition-all duration-300 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ShoppingBag className="h-4 w-4 stroke-[2] shrink-0" />
            <span className="truncate">
              {inStock ? (
                <>
                  <span>Add to Bag</span>
                  <span className="hidden min-[390px]:inline"> &middot; {formatPKR(currentPrice * quantity)}</span>
                </>
              ) : (
                "Sold Out"
              )}
            </span>
          </button>

          {/* Wishlist Heart Button */}
          <button
            type="button"
            onClick={handleToggleWishlist}
            className={`h-12 w-12 rounded-full border border-border bg-surface flex items-center justify-center transition-all cursor-pointer active:scale-95 shrink-0 ${
              isWishlisted
                ? "border-rose-500 text-rose-500 bg-rose-50 dark:bg-rose-950/30 shadow-2xs"
                : "text-foreground/80 hover:border-rose-400 hover:text-rose-500 hover:bg-rose-50/15"
            }`}
            aria-label={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
            title={isWishlisted ? "Saved in wishlist" : "Save to wishlist"}
          >
            <Heart
              className={`h-4 w-4 transition-transform ${
                isWishlisted ? "fill-rose-500 scale-110" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {/* Nationwide Free Delivery Active Banner */}
      {freeDeliveryInfo.isActive && (
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300/80 dark:border-emerald-800 text-xs font-semibold text-emerald-950 dark:text-emerald-200 shadow-2xs">
          <Truck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{freeDeliveryInfo.label} &bull; Rs. 0 shipping across all Pakistan!</span>
        </div>
      )}

      {/* 5. REASSURANCE & ARTISANAL GUARANTEE (Modern 3-Card Grid) */}
      <div className="pt-2">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className={`rounded-xl border p-3 flex items-start gap-2.5 shadow-2xs transition ${
            freeDeliveryInfo.isActive
              ? "border-emerald-300 dark:border-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/20"
              : "border-border/80 bg-surface"
          }`}>
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
              freeDeliveryInfo.isActive ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-gold/15 text-gold-dark dark:text-gold"
            }`}>
              <Truck className="h-3.5 w-3.5" />
            </div>
            <div>
              <span className="block text-xs font-bold text-foreground">
                {freeDeliveryInfo.isActive ? "Free Delivery" : "Express Shipping"}
              </span>
              <span className="text-[11px] text-muted-foreground leading-snug">
                {freeDeliveryInfo.isActive ? "All over Pakistan (Active)" : "2–4 days insured delivery"}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-border/80 bg-surface p-3 flex items-start gap-2.5 shadow-2xs">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/15 flex items-center justify-center shrink-0 mt-0.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <span className="block text-xs font-bold text-foreground">Artisanal Extrait</span>
              <span className="text-[11px] text-muted-foreground leading-snug">30%+ pure oil formulation</span>
            </div>
          </div>

          <div className="rounded-xl border border-border/80 bg-surface p-3 flex items-start gap-2.5 shadow-2xs">
            <div className="w-7 h-7 rounded-lg bg-gold/15 flex items-center justify-center shrink-0 mt-0.5">
              <Banknote className="h-3.5 w-3.5 text-gold-dark dark:text-gold" />
            </div>
            <div>
              <span className="block text-xs font-bold text-foreground">Cash on Delivery</span>
              <span className="text-[11px] text-muted-foreground leading-snug">Safe doorstep payment</span>
            </div>
          </div>
        </div>
      </div>

      {/* 6. MOBILE STICKY FLOATING BUY BAR (< sm screens) */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/95 dark:bg-neutral-900/95 backdrop-blur-md border-t border-border p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-3 shadow-2xl animate-in slide-in-from-bottom-2">
        <div className="flex flex-col">
          <span className="font-cinzel text-base font-bold text-foreground">
            {formatPKR(currentPrice)}
          </span>
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider">
            {selectedVariant.size} &middot; {inStock ? "In Stock" : "Sold Out"}
          </span>
        </div>

        <button
          type="button"
          onClick={handleAddToCart}
          disabled={!inStock}
          className="flex-1 py-2.5 px-4 rounded-full bg-charcoal dark:bg-gold text-white dark:text-charcoal font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md active:scale-95 disabled:opacity-50"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>Add to Bag</span>
        </button>
      </div>
    </div>
  );
}
