import Link from "next/link";
import { ProductCard, ProductCardProps } from "@/components/products/product-card";
import { ArrowRight, Sparkles } from "lucide-react";

interface FeaturedProductsProps {
  title: string;
  subtitle: string;
  products: ProductCardProps[];
  viewAllHref?: string;
}

export function FeaturedProducts({
  title,
  subtitle,
  products,
  viewAllHref = "/shop",
}: FeaturedProductsProps) {
  if (products.length === 0) return null;

  return (
    <section className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-border/60">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 sm:mb-14 gap-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/10 border border-gold/25 text-gold-dark dark:text-gold text-[10px] sm:text-[11px] uppercase tracking-[0.25em] font-medium mb-2.5">
            <Sparkles className="w-3 h-3 text-gold" />
            <span>{subtitle}</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-light tracking-tight text-foreground">
            {title}
          </h2>
          <p className="mt-1 text-lg sm:text-xl font-serif italic text-gold-dark dark:text-gold font-normal">
            Distilled For The Discerning
          </p>
        </div>

        <Link
          href={viewAllHref}
          className="group inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full border border-border/80 hover:border-gold bg-surface text-xs uppercase tracking-[0.18em] font-semibold text-foreground hover:text-gold transition-all duration-300 shadow-xs hover:shadow-md self-start md:self-auto"
        >
          <span>View Entire Catalog</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-7">
        {products.map((product) => (
          <ProductCard key={product.id} {...product} />
        ))}
      </div>
    </section>
  );
}
