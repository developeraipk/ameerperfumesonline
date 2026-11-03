import Link from "next/link";
import { ProductCard, ProductCardProps } from "@/components/products/product-card";
import { ArrowRight, Store, Flame } from "lucide-react";

interface FeaturedProductsProps {
  title: string;
  subtitle: string;
  products: ProductCardProps[];
  viewAllHref?: string;
  badgeText?: string;
}

export function FeaturedProducts({
  title,
  subtitle,
  products,
  viewAllHref = "/shop",
  badgeText = "Top 4 Best Sellers",
}: FeaturedProductsProps) {
  if (products.length === 0) return null;

  return (
    <section className="py-16 sm:py-20 lg:py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-border/60">
      {/* 1. Header with Modern Editorial Typography & Action */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 sm:mb-14 gap-6">
        <div>
          {/* Top Pill Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/15 border border-gold/30 text-gold-dark dark:text-gold text-[10px] sm:text-[11px] uppercase tracking-[0.22em] font-bold mb-3">
            <Flame className="w-3.5 h-3.5 text-gold fill-gold" />
            <span>{badgeText}</span>
          </div>

          {/* Section Main Title */}
          <h2 className="font-cinzel text-3xl sm:text-4xl md:text-5xl font-medium tracking-tight text-foreground">
            {title}
          </h2>

          {/* Subtitle Accent */}
          <p className="mt-2 text-lg sm:text-xl font-serif italic text-gold-dark dark:text-gold font-normal">
            {subtitle}
          </p>
        </div>

        {/* Top Desktop/Tablet View Store Link */}
        <Link
          href={viewAllHref}
          className="group inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full border border-border/80 hover:border-gold bg-surface text-xs uppercase tracking-[0.18em] font-semibold text-foreground hover:text-gold transition-all duration-300 self-start md:self-auto shadow-none"
        >
          <Store className="h-3.5 w-3.5 text-gold group-hover:scale-110 transition-transform" />
          <span>View All Perfumes</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>

      {/* 2. Responsive 4-Column Perfumes Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 lg:gap-7">
        {products.slice(0, 4).map((product) => (
          <ProductCard key={product.id} {...product} />
        ))}
      </div>

      {/* 3. Centered Modern "View Full Store" Button Below Cards (Ultra-Visible on Mobile & Desktop) */}
      <div className="mt-12 sm:mt-16 flex flex-col sm:flex-row items-center justify-center gap-4 text-center">
        <Link
          href={viewAllHref}
          className="group inline-flex items-center justify-center gap-3 w-full sm:w-auto px-8 sm:px-10 py-3.5 sm:py-4 rounded-full bg-charcoal dark:bg-gold text-white dark:text-charcoal hover:bg-gold dark:hover:bg-gold-light hover:text-charcoal font-bold text-xs uppercase tracking-[0.2em] transition-all duration-300 hover:scale-105 active:scale-95 shadow-none"
        >
          <Store className="w-4 h-4 text-gold dark:text-charcoal group-hover:text-charcoal transition-colors shrink-0" />
          <span>Explore Full Store · View All Perfumes</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1 shrink-0" />
        </Link>
      </div>
    </section>
  );
}
