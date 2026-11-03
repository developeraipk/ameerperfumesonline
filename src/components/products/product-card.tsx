import Link from "next/link";
import Image from "next/image";
import { formatPKR } from "@/lib/format";
import { Star, Eye, Flame } from "lucide-react";

export interface ProductCardProps {
  id: string;
  name: string;
  slug: string;
  brand: string;
  fragranceFamily?: string | null;
  shortDescription?: string | null;
  isFeatured?: boolean;
  isBestseller?: boolean;
  images: Array<{ url: string; altText?: string | null }>;
  variants: Array<{
    size: string;
    price: number | string | { toString(): string };
    compareAtPrice?: number | string | { toString(): string } | null;
    stockQuantity: number;
  }>;
}

export function ProductCard({
  name,
  slug,
  fragranceFamily,
  shortDescription,
  isFeatured,
  isBestseller,
  images,
  variants,
}: ProductCardProps) {
  const primaryImage =
    images[0]?.url ||
    "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=800&q=80";
  const lowestVariant = variants[0];
  const lowestPrice = lowestVariant ? Number(lowestVariant.price.toString()) : 0;
  const compareAt = lowestVariant?.compareAtPrice
    ? Number(lowestVariant.compareAtPrice.toString())
    : null;
  const discountPct =
    compareAt && compareAt > lowestPrice
      ? Math.round(((compareAt - lowestPrice) / compareAt) * 100)
      : null;

  return (
    <div className="group relative flex flex-col bg-surface rounded-2xl border border-border/80 hover:border-gold/60 transition-all duration-500 hover:shadow-[0_16px_36px_rgba(0,0,0,0.08)] dark:hover:shadow-[0_16px_36px_rgba(0,0,0,0.45)] p-3 sm:p-3.5">
      {/* 1. Image Container with Warm Pedestal Background */}
      <Link
        href={`/products/${slug}`}
        className="relative aspect-4/5 w-full rounded-xl overflow-hidden bg-[#f5f2eb] dark:bg-[#141413] block transition-transform duration-500"
      >
        <Image
          src={primaryImage}
          alt={name}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-108"
        />

        {/* Ambient Vignette Gradient */}
        <div className="absolute inset-0 bg-linear-to-t from-black/40 via-transparent to-black/10 opacity-60 group-hover:opacity-40 transition-opacity" />

        {/* Floating Badges (Top Left) */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5 z-10">
          {isBestseller && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] uppercase tracking-[0.18em] font-bold bg-gold text-charcoal shadow-sm">
              <Flame className="w-2.5 h-2.5 fill-charcoal" />
              <span>Bestseller</span>
            </span>
          )}
          {isFeatured && !isBestseller && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[9px] uppercase tracking-[0.2em] font-semibold bg-charcoal/80 dark:bg-white/85 text-white dark:text-black backdrop-blur-md shadow-sm">
              Private Reserve
            </span>
          )}
          {discountPct && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] uppercase tracking-wider font-bold bg-rose-600 text-white shadow-xs">
              Save {discountPct}%
            </span>
          )}
        </div>

        {/* Floating Quick Action Overlay on Hover */}
        <div className="absolute inset-x-2.5 bottom-2.5 z-10 translate-y-3 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
          <span className="w-full py-2.5 px-3 bg-white/95 dark:bg-charcoal/95 backdrop-blur-md text-foreground text-[11px] uppercase tracking-[0.2em] font-semibold rounded-lg shadow-lg border border-border/80 flex items-center justify-center gap-2 hover:bg-gold hover:text-charcoal transition-all">
            <Eye className="w-3.5 h-3.5" />
            <span>Discover Scent</span>
          </span>
        </div>
      </Link>

      {/* 2. Details & Pricing */}
      <div className="pt-3.5 pb-1 px-1.5 flex flex-col flex-1 justify-between text-left">
        <div>
          {/* Fragrance Family & Rating */}
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[10px] uppercase tracking-[0.22em] text-gold-dark dark:text-gold font-medium truncate">
              {fragranceFamily || "Extrait de Parfum"}
            </span>

            {/* 5-Star Social Proof Indicator */}
            <div className="flex items-center gap-1 shrink-0">
              <div className="flex text-amber-500">
                <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
              </div>
              <span className="text-[10px] font-semibold text-muted">4.9</span>
            </div>
          </div>

          {/* Product Name */}
          <Link href={`/products/${slug}`} className="block group/title">
            <h3 className="font-serif text-base sm:text-lg font-medium text-foreground group-hover/title:text-gold-dark dark:group-hover/title:text-gold transition-colors line-clamp-1 leading-snug">
              {name}
            </h3>
          </Link>

          {/* Micro description note */}
          {shortDescription && (
            <p className="mt-1 text-[11px] text-muted line-clamp-1 font-light leading-relaxed">
              {shortDescription}
            </p>
          )}
        </div>

        {/* Price & Size Pill */}
        <div className="mt-3 pt-2.5 border-t border-border/60 flex items-center justify-between">
          <div className="flex items-baseline gap-1.5">
            <span className="font-serif text-base sm:text-lg font-semibold text-foreground">
              {formatPKR(lowestPrice)}
            </span>
            {compareAt && compareAt > lowestPrice && (
              <span className="text-xs text-muted line-through font-light">
                {formatPKR(compareAt)}
              </span>
            )}
          </div>

          {lowestVariant?.size && (
            <span className="text-[10px] uppercase tracking-wider text-muted font-medium bg-surface-warm px-2 py-0.5 rounded-sm border border-border/50">
              {lowestVariant.size}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
