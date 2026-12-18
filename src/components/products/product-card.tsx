"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { formatPKR } from "@/lib/format";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary-url";
import { Star, Eye, Flame, ShoppingBag, Heart } from "lucide-react";
import { useCartStore } from "@/stores/cart-store";
import { useUiStore } from "@/stores/ui-store";
import { useWishlistStore } from "@/stores/wishlist-store";
import { useIsMounted } from "@/hooks/use-is-mounted";
import { toast } from "sonner";

export interface ProductCardProps {
  id: string;
  name: string;
  slug: string;
  brand: string;
  shortDescription?: string | null;
  isFeatured?: boolean;
  isBestseller?: boolean;
  images: Array<{ url: string; altText?: string | null }>;
  variants: Array<{
    id?: string;
    sku?: string;
    size: string;
    price: number | string | { toString(): string };
    compareAtPrice?: number | string | { toString(): string } | null;
    stockQuantity: number;
  }>;
}

export function ProductCard({
  id,
  name,
  slug,
  shortDescription,
  isFeatured,
  isBestseller,
  images,
  variants,
}: ProductCardProps) {
  const isMounted = useIsMounted();
  const toggleItem = useWishlistStore((state) => state.toggleItem);
  const isInWishlist = useWishlistStore((state) => state.isInWishlist);
  const isWishlisted = isMounted ? isInWishlist(id) : false;
  const [isHovered, setIsHovered] = useState(false);

  const addItem = useCartStore((state) => state.addItem);
  const openCart = useUiStore((state) => state.openCart);

  const primaryImage =
    images[0]?.url ||
    "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=800&q=80";
  const secondaryImage = images[1]?.url
    ? optimizeCloudinaryUrl(images[1].url, 640)
    : null;

  const [fallbackFor, setFallbackFor] = useState<string | null>(null);
  const currentImg =
    fallbackFor === primaryImage
      ? "/images/Ameer.webp"
      : optimizeCloudinaryUrl(primaryImage, 640);

  const lowestVariant = variants[0];
  const lowestPrice = lowestVariant ? Number(lowestVariant.price.toString()) : 0;
  const compareAt = lowestVariant?.compareAtPrice
    ? Number(lowestVariant.compareAtPrice.toString())
    : null;
  const discountPct =
    compareAt && compareAt > lowestPrice
      ? Math.round(((compareAt - lowestPrice) / compareAt) * 100)
      : null;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!lowestVariant) return;

    addItem(
      {
        variantId: lowestVariant.id || `${id}-${lowestVariant.size}`,
        productId: id,
        name,
        size: lowestVariant.size,
        sku: lowestVariant.sku || `SKU-${slug}`,
        price: lowestPrice,
        image: primaryImage,
        maxStock: 99,
      },
      1
    );

    toast.success("Added to Bag", {
      description: `${name} (${lowestVariant.size}) has been added to your shopping bag.`,
    });

    openCart();
  };

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const wasAdded = toggleItem({
      productId: id,
      name,
      slug,
      price: lowestPrice,
      compareAtPrice: compareAt,
      image: primaryImage,
      variantId: lowestVariant?.id || `${id}-${lowestVariant?.size || "standard"}`,
      size: lowestVariant?.size || "Standard",
      sku: lowestVariant?.sku || `SKU-${slug}`,
      maxStock: 99,
      addedAt: Date.now(),
    });

    if (wasAdded) {
      toast.success("Saved to Favorites", {
        description: `${name} stored in your cache wishlist.`,
      });
    } else {
      toast.info("Removed from Favorites", {
        description: `${name} removed from your saved list.`,
      });
    }
  };

  return (
    <div
      className="group relative flex flex-col bg-surface/90 dark:bg-surface/50 backdrop-blur-xs rounded-2xl sm:rounded-3xl border border-border/80 dark:border-white/10 hover:border-gold/70 dark:hover:border-gold/60 transition-all duration-500 hover:shadow-2xl overflow-hidden text-left shadow-none"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* 1. VISUAL FLACON SHOWCASE (Fills the entire top width of the card edge-to-edge) */}
      <Link
        href={`/products/${slug}`}
        className="relative aspect-4/5 w-full block overflow-hidden bg-radial from-[#faf8f4] to-[#ebe5da] dark:from-[#1b1b19] dark:to-[#111110]"
      >
        {/* Primary Flacon Image */}
        <Image
          src={currentImg}
          alt={name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 20vw"
          loading="lazy"
          onError={() => setFallbackFor(primaryImage)}
          className={`object-cover object-center transition-all duration-700 ease-out ${
            secondaryImage && isHovered
              ? "opacity-0 scale-105"
              : "opacity-100 group-hover:scale-106"
          }`}
        />

        {/* Secondary Alternate View Image on Hover (if available) */}
        {secondaryImage && (
          <Image
            src={secondaryImage}
            alt={`${name} Alternate View`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className={`object-cover object-center transition-all duration-700 ease-out ${
              isHovered ? "opacity-100 scale-104" : "opacity-0 scale-100"
            }`}
          />
        )}

        {/* Subtle Ambient Vignette */}
        <div className="absolute inset-0 bg-linear-to-t from-black/50 via-transparent to-black/10 opacity-40 group-hover:opacity-20 transition-opacity pointer-events-none" />

        {/* TOP BADGE ROW */}
        <div className="absolute top-2.5 inset-x-2.5 sm:top-3 sm:inset-x-3 flex items-center justify-between z-10 pointer-events-none">
          {/* Left Badges */}
          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 pointer-events-auto">
            {isBestseller && (
              <span className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[8.5px] sm:text-[9px] uppercase tracking-[0.16em] font-extrabold bg-gold text-charcoal shadow-xs">
                <Flame className="w-2.5 h-2.5 fill-charcoal" />
                <span>Bestseller</span>
              </span>
            )}
            {isFeatured && !isBestseller && (
              <span className="inline-flex items-center px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[8.5px] sm:text-[9px] uppercase tracking-[0.16em] font-semibold bg-charcoal/80 dark:bg-white/90 text-white dark:text-charcoal backdrop-blur-md shadow-xs">
                Private Vault
              </span>
            )}
            {discountPct && (
              <span className="inline-flex items-center px-1.5 sm:px-2 py-0.5 rounded-full text-[8.5px] sm:text-[9px] uppercase tracking-wider font-bold bg-rose-600 text-white shadow-xs">
                -{discountPct}%
              </span>
            )}
          </div>

          {/* Right Wishlist Heart Button */}
          <button
            onClick={handleToggleWishlist}
            aria-label={isWishlisted ? "Remove from favorites" : "Save to favorites"}
            title={isWishlisted ? "In your saved favorites" : "Save to favorites"}
            className="w-8 h-8 sm:w-8.5 sm:h-8.5 rounded-full bg-white/90 dark:bg-black/75 backdrop-blur-md flex items-center justify-center text-foreground hover:text-rose-500 hover:bg-white dark:hover:bg-black transition-all cursor-pointer pointer-events-auto shadow-xs active:scale-90"
          >
            <Heart
              className={`w-4 h-4 transition-all duration-300 ${
                isWishlisted
                  ? "fill-rose-500 text-rose-500 scale-110 drop-shadow-xs"
                  : "text-foreground/75 hover:text-rose-500"
              }`}
            />
          </button>
        </div>

        {/* DESKTOP QUICK ACTION OVERLAY (Slides up smoothly on hover) */}
        <div className="hidden sm:flex absolute inset-x-2.5 bottom-2.5 z-20 gap-1.5 translate-y-3 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
          <button
            onClick={handleQuickAdd}
            className="flex-1 py-2 px-2.5 bg-charcoal dark:bg-gold text-white dark:text-charcoal hover:bg-gold dark:hover:bg-gold-light hover:text-charcoal font-bold text-[11px] xl:text-xs uppercase tracking-[0.12em] rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md active:scale-95"
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Add to Bag</span>
          </button>

          <span
            className="w-8 h-8 xl:w-9 xl:h-9 rounded-xl bg-white/90 dark:bg-charcoal/90 text-foreground hover:bg-gold hover:text-charcoal flex items-center justify-center transition-all shadow-md shrink-0"
            title="View Details"
          >
            <Eye className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
          </span>
        </div>
      </Link>

      {/* 2. PRODUCT DETAILS & PRICING (Comfortable inner padding) */}
      <div className="p-3.5 sm:p-4 lg:p-3.5 xl:p-4.5 flex flex-col flex-1 justify-between">
        <div>
          {/* Olfactory / Perfume Type & Star Rating */}
          <div className="flex items-center justify-between gap-1.5 mb-1.5">
            <span className="text-[9.5px] sm:text-[10px] uppercase tracking-[0.2em] text-gold-dark dark:text-gold font-semibold truncate">
              Extrait de Parfum
            </span>

            {/* 5-Star Social Proof */}
            <div className="flex items-center gap-1 shrink-0">
              <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
              <span className="text-[10.5px] sm:text-[11px] font-bold text-foreground">4.9</span>
            </div>
          </div>

          {/* Product Name in Royal Cinzel Font */}
          <Link href={`/products/${slug}`} className="block group/title">
            <h3 className="font-cinzel text-sm sm:text-base lg:text-[15px] xl:text-base font-semibold text-foreground group-hover/title:text-gold-dark dark:group-hover/title:text-gold transition-colors line-clamp-1 leading-snug tracking-wide">
              {name}
            </h3>
          </Link>

          {/* Short Note / Description */}
          {shortDescription && (
            <p className="mt-1 text-[11px] text-muted line-clamp-1 font-normal leading-relaxed">
              {shortDescription}
            </p>
          )}
        </div>

        {/* Pricing & Size Pill */}
        <div className="mt-3 pt-2.5 border-t border-border/60 flex items-center justify-between gap-1.5">
          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="font-cinzel text-xs sm:text-sm lg:text-[13.5px] xl:text-[15px] font-bold text-foreground">
              {formatPKR(lowestPrice)}
            </span>
            {compareAt && compareAt > lowestPrice && (
              <span className="text-[10px] sm:text-[11px] text-muted line-through font-normal">
                {formatPKR(compareAt)}
              </span>
            )}
          </div>

          {lowestVariant?.size && (
            <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-foreground/80 font-semibold bg-surface-warm/80 dark:bg-charcoal/80 px-2 sm:px-2.5 py-0.5 rounded-full border border-border/70 dark:border-white/10 shrink-0">
              {lowestVariant.size}
            </span>
          )}
        </div>

        {/* MOBILE INSTANT ADD TO BAG BUTTON (Visible on touchscreens < sm) */}
        <button
          onClick={handleQuickAdd}
          className="mt-3 sm:hidden w-full min-h-[42px] py-2.5 px-3 rounded-xl bg-charcoal dark:bg-gold text-white dark:text-charcoal font-bold text-[11px] uppercase tracking-[0.14em] flex items-center justify-center gap-1.5 transition-all active:scale-95 shadow-xs cursor-pointer"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>Add to Bag</span>
        </button>
      </div>
    </div>
  );
}
