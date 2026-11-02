import Link from "next/link";
import { ProductCard, ProductCardProps } from "@/components/products/product-card";
import { ArrowRight } from "lucide-react";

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
    <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-border/60">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
        <div>
          <span className="text-[11px] uppercase tracking-[0.3em] text-gold-dark font-medium block mb-2">
            {subtitle}
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-light tracking-wide text-foreground">
            {title}
          </h2>
        </div>

        <Link
          href={viewAllHref}
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] font-medium text-foreground hover:text-gold-dark transition-colors self-start md:self-auto"
        >
          <span>View Entire Catalog</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
        {products.map((product) => (
          <ProductCard key={product.id} {...product} />
        ))}
      </div>
    </section>
  );
}
