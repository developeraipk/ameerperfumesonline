import { notFound } from "next/navigation";
import { ProductService } from "@/services/product-service";
import { ProductGallery } from "@/components/products/product-gallery";
import { VariantSelector } from "@/components/products/variant-selector";
import { ProductCard } from "@/components/products/product-card";
import { Sparkles, Layers, ShieldCheck, Star } from "lucide-react";
import type { Metadata } from "next";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await ProductService.getProductBySlug(slug);

  if (!product) {
    return { title: "Product Not Found | Ameer Perfumes" };
  }

  return {
    title: `${product.name} | Ameer Perfumes`,
    description: product.shortDescription || product.description.slice(0, 160),
    openGraph: {
      title: `${product.name} | Ameer Perfumes`,
      description: product.shortDescription || product.description.slice(0, 160),
      images: product.images[0]?.url ? [{ url: product.images[0].url }] : [],
    },
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await ProductService.getProductBySlug(slug);

  if (!product || product.status !== "ACTIVE") {
    notFound();
  }

  const relatedProducts = await ProductService.getRelatedProducts(
    product.id,
    product.fragranceFamily,
    4
  );

  const primaryImage = product.images[0]?.url;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
      {/* Top Product Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-start">
        {/* Left: Gallery */}
        <div>
          <ProductGallery
            images={product.images.map((img) => ({
              id: img.id,
              url: img.url,
              altText: img.altText,
              isPrimary: img.isPrimary,
            }))}
            productName={product.name}
          />
        </div>

        {/* Right: Info & Variant Selection */}
        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-2 text-xs uppercase tracking-[0.25em] text-gold-dark font-medium">
              <Sparkles className="h-3.5 w-3.5 text-gold" />
              <span>{product.brand}</span>
              {product.fragranceFamily && (
                <>
                  <span>•</span>
                  <span>{product.fragranceFamily}</span>
                </>
              )}
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-light tracking-tight text-foreground leading-[1.15]">
              {product.name}
            </h1>

            {product.shortDescription && (
              <p className="mt-3 text-sm text-muted font-light leading-relaxed">
                {product.shortDescription}
              </p>
            )}
          </div>

          {/* Interactive Variant Selection (Sizes, Price, Cart, Wishlist) */}
          <VariantSelector
            productId={product.id}
            productName={product.name}
            productImage={primaryImage}
            variants={product.variants.map((v) => ({
              id: v.id,
              sku: v.sku,
              size: v.size,
              price: v.price.toString(),
              compareAtPrice: v.compareAtPrice ? v.compareAtPrice.toString() : null,
              stockQuantity: v.stockQuantity,
              isAvailable: v.isAvailable,
            }))}
          />

          {/* Fragrance Notes Architecture */}
          {(product.topNotes || product.middleNotes || product.baseNotes) && (
            <div className="pt-8 border-t border-border space-y-4">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-gold" />
                <h3 className="text-xs uppercase tracking-[0.2em] font-medium text-foreground">
                  Olfactory Pyramid & Notes
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {product.topNotes && (
                  <div className="p-4 bg-surface border border-border">
                    <span className="text-[10px] uppercase tracking-widest text-gold-dark font-medium block mb-1">
                      Top Notes
                    </span>
                    <p className="text-xs text-foreground font-light leading-relaxed">
                      {product.topNotes}
                    </p>
                  </div>
                )}

                {product.middleNotes && (
                  <div className="p-4 bg-surface border border-border">
                    <span className="text-[10px] uppercase tracking-widest text-gold-dark font-medium block mb-1">
                      Heart Notes
                    </span>
                    <p className="text-xs text-foreground font-light leading-relaxed">
                      {product.middleNotes}
                    </p>
                  </div>
                )}

                {product.baseNotes && (
                  <div className="p-4 bg-surface border border-border">
                    <span className="text-[10px] uppercase tracking-widest text-gold-dark font-medium block mb-1">
                      Base Resins
                    </span>
                    <p className="text-xs text-foreground font-light leading-relaxed">
                      {product.baseNotes}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Description Section */}
          <div className="pt-8 border-t border-border">
            <h3 className="text-xs uppercase tracking-[0.2em] font-medium text-foreground mb-3">
              The Formulation Story
            </h3>
            <div className="text-xs sm:text-sm text-muted font-light leading-relaxed space-y-3">
              {product.description}
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section className="mt-24 pt-16 border-t border-border">
        <div className="flex items-center justify-between mb-8">
          <div>
            <span className="text-[10px] uppercase tracking-[0.25em] text-gold-dark font-medium block mb-1">
              Patron Impressions
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-light text-foreground">
              Customer Reviews ({product.reviews.length})
            </h2>
          </div>
        </div>

        {product.reviews.length === 0 ? (
          <div className="border border-border/80 bg-surface/40 p-8 text-center text-xs text-muted">
            <p>Be the first to review {product.name} after your delivery.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {product.reviews.map((rev) => (
              <div key={rev.id} className="p-6 bg-surface border border-border">
                <div className="flex items-center gap-1 text-gold mb-2">
                  {[...Array(rev.rating)].map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
                {rev.title && (
                  <h4 className="text-sm font-medium text-foreground mb-1">{rev.title}</h4>
                )}
                <p className="text-xs text-muted font-light leading-relaxed italic">
                  “{rev.comment}”
                </p>
                <div className="mt-4 pt-3 border-t border-border/50 text-[11px] text-muted flex items-center justify-between">
                  <span>{rev.user.name || "Fragrance Connoisseur"}</span>
                  {rev.isVerifiedPurchase && (
                    <span className="text-gold-dark font-medium flex items-center gap-1">
                      <ShieldCheck className="h-3 w-3" /> Verified Purchase
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Related Products Carousel / Grid */}
      {relatedProducts.length > 0 && (
        <section className="mt-24 pt-16 border-t border-border">
          <div className="text-center max-w-xl mx-auto mb-12">
            <span className="text-[10px] uppercase tracking-[0.25em] text-gold-dark font-medium block mb-1">
              Complementary Compositions
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-light text-foreground">
              You May Also Appreciate
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((rel) => (
              <ProductCard
                key={rel.id}
                id={rel.id}
                name={rel.name}
                slug={rel.slug}
                brand={rel.brand}
                fragranceFamily={rel.fragranceFamily}
                shortDescription={rel.shortDescription}
                images={rel.images.map((img) => ({ url: img.url, altText: img.altText }))}
                variants={rel.variants.map((v) => ({
                  size: v.size,
                  price: v.price.toString(),
                  compareAtPrice: v.compareAtPrice ? v.compareAtPrice.toString() : null,
                  stockQuantity: v.stockQuantity,
                }))}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
