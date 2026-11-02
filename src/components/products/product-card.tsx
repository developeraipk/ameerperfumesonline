import Link from "next/link";
import Image from "next/image";
import { formatPKR } from "@/lib/format";
import { Badge } from "@/components/ui/badge";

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
  variants: Array<{ size: string; price: number | string | { toString(): string }; compareAtPrice?: number | string | { toString(): string } | null; stockQuantity: number }>;
}

export function ProductCard({
  name,
  slug,
  fragranceFamily,
  isFeatured,
  isBestseller,
  images,
  variants,
}: ProductCardProps) {
  const primaryImage = images[0]?.url || "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=800&q=80";
  const lowestVariant = variants[0];
  const lowestPrice = lowestVariant ? Number(lowestVariant.price.toString()) : 0;
  const compareAt = lowestVariant?.compareAtPrice ? Number(lowestVariant.compareAtPrice.toString()) : null;

  return (
    <div className="group flex flex-col bg-surface border border-border transition-all duration-300 hover:border-gold/60 hover:shadow-lg">
      {/* Image Container */}
      <Link href={`/products/${slug}`} className="relative aspect-4/5 w-full bg-surface-warm overflow-hidden block">
        <Image
          src={primaryImage}
          alt={name}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
          {isBestseller && (
            <Badge variant="gold" className="tracking-widest">
              Bestseller
            </Badge>
          )}
          {isFeatured && !isBestseller && (
            <Badge variant="default" className="tracking-widest">
              Featured
            </Badge>
          )}
        </div>

        {/* Subtle hover overlay button */}
        <div className="absolute inset-x-0 bottom-0 p-4 bg-linear-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex justify-center">
          <span className="w-full text-center py-2.5 bg-background text-foreground text-xs uppercase tracking-[0.2em] font-medium shadow-sm hover:bg-gold-dark hover:text-white transition-colors">
            View Fragrance
          </span>
        </div>
      </Link>

      {/* Details */}
      <div className="p-5 flex flex-col flex-1 justify-between text-center">
        <div>
          {fragranceFamily && (
            <span className="text-[10px] uppercase tracking-[0.25em] text-gold-dark font-medium block mb-1">
              {fragranceFamily}
            </span>
          )}
          <Link href={`/products/${slug}`}>
            <h3 className="font-serif text-lg font-light tracking-wide text-foreground group-hover:text-gold-dark transition-colors line-clamp-1">
              {name}
            </h3>
          </Link>
        </div>

        <div className="mt-4 pt-3 border-t border-border/50 flex items-center justify-center gap-2">
          <span className="text-xs text-muted tracking-wider">From</span>
          <span className="font-serif text-base font-normal text-foreground">
            {formatPKR(lowestPrice)}
          </span>
          {compareAt && compareAt > lowestPrice && (
            <span className="text-xs text-muted line-through">
              {formatPKR(compareAt)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
