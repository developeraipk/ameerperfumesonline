import Link from "next/link";
import { ProductCard, ProductCardProps } from "@/components/products/product-card";
import { ArrowRight, Flame } from "lucide-react";

interface FeaturedProductsProps {
  title: string;
  subtitle: string;
  products: ProductCardProps[];
  viewAllHref?: string;
  badgeText?: string;
  maxItems?: number;
}

export function FeaturedProducts({
  title,
  subtitle,
  products,
  viewAllHref = "/shop",
  badgeText = "Top 5 Best Sellers",
  maxItems = 5,
}: FeaturedProductsProps) {
  if (products.length === 0) return null;

  const itemsToRender = products.slice(0, maxItems);
  const isFiveItems = itemsToRender.length === 5;

  return (
    <section className="py-14 sm:py-18 lg:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-border/60">
      {/* 1. Header with Modern Editorial Typography & Action */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 sm:mb-12 gap-5">
        <div>
          {/* Top Pill Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/15 border border-gold/30 text-gold-dark dark:text-gold text-[10px] sm:text-[11px] uppercase tracking-[0.22em] font-bold mb-2.5">
            <Flame className="w-3.5 h-3.5 text-gold fill-gold" />
            <span>{badgeText}</span>
          </div>

          {/* Section Main Title in Cinzel */}
          <h2 className="font-cinzel text-3xl sm:text-4xl md:text-5xl font-medium tracking-tight text-foreground">
            {title}
          </h2>

          {/* Subtitle Accent */}
          <p className="mt-1.5 text-base sm:text-lg font-serif italic text-gold-dark dark:text-gold font-normal">
            {subtitle}
          </p>
        </div>

        {/* Top Desktop Link */}
        <Link
          href={viewAllHref}
          className="group inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-full border border-border/80 hover:border-gold bg-surface text-xs uppercase tracking-[0.16em] font-semibold text-foreground hover:text-gold transition-all duration-300 self-start md:self-auto shadow-none"
        >
          <span>View All</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>

      {/* 2. Responsive Perfumes Grid (5 Columns for Top 5, 4 Columns for 4 items) */}
      <div
        className={
          isFiveItems
            ? "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-4.5 lg:gap-5"
            : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 lg:gap-7"
        }
      >
        {itemsToRender.map((product) => (
          <ProductCard key={product.id} {...product} />
        ))}
      </div>

      {/* 3. Centered Refined "View All Perfumes" Button Below Cards */}
      <div className="mt-10 sm:mt-12 flex items-center justify-center text-center">
        <Link
          href={viewAllHref}
          className="group inline-flex items-center justify-center gap-2.5 px-6 sm:px-7 py-2.5 sm:py-3 rounded-full bg-charcoal dark:bg-gold text-white dark:text-charcoal hover:bg-gold dark:hover:bg-gold-light hover:text-charcoal font-semibold text-xs uppercase tracking-[0.16em] transition-all duration-300 hover:scale-105 active:scale-95 shadow-none"
        >
          <span>View All Perfumes</span>
          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1 shrink-0" />
        </Link>
      </div>
    </section>
  );
}
