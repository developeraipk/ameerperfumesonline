import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ProductService } from "@/services/product-service";
import { ProductGallery } from "@/components/products/product-gallery";
import { VariantSelector } from "@/components/products/variant-selector";
import { ProductCard } from "@/components/products/product-card";
import { ProductReviews } from "@/components/products/product-reviews";
import { getTestimonialsSettings } from "@/lib/testimonials-server";
import {
  ChevronRight,
  Clock,
  Wind,
  Droplets,
  ShieldCheck,
  Truck,
} from "lucide-react";
import type { Metadata } from "next";

export const revalidate = 300; // ISR: Cache product page for 5 minutes

export async function generateStaticParams() {
  try {
    const products = await prisma.product.findMany({
      where: { status: "ACTIVE" },
      select: { slug: true },
    });
    return products.map((p) => ({ slug: p.slug }));
  } catch (error) {
    console.error("Failed to generate static params for products:", error);
    return [];
  }
}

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
    title: `${product.name} — Extrait de Parfum | Ameer Perfumes`,
    description: product.shortDescription || product.description.slice(0, 160),
    openGraph: {
      title: `${product.name} — Luxury Fragrances | Ameer Perfumes`,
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

  const [relatedProducts, testimonialsSettings] = await Promise.all([
    ProductService.getRelatedProducts(product.id, 4),
    getTestimonialsSettings(),
  ]);
  const primaryImage = product.images[0]?.url;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 sm:pt-4 pb-8 sm:pb-12 font-sans text-foreground">
      {/* TOP PRODUCT SHOWCASE GRID - BALANCED LUXURY SPLIT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left Column: Product Gallery (5 cols on lg, perfectly sized & sticky) */}
        <div className="lg:col-span-5 flex justify-center w-full">
          <ProductGallery
            images={product.images.map((img) => ({
              id: img.id,
              url: img.url,
              altText: img.altText,
              isPrimary: img.isPrimary,
            }))}
            productName={product.name}
            badge={product.isBestseller ? "Bestseller" : product.isFeatured ? "Private Vault" : null}
          />
        </div>

        {/* Right Column: Information, Pricing & Flacon Selector (7 cols on lg) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Brand & Formulation Header */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              {/* Brand Tag */}
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-gold/15 border border-gold/30 text-[10px] font-bold uppercase tracking-[0.2em] text-gold-dark dark:text-gold shadow-2xs">
                <span>{product.brand || "Ameer Perfumes"}</span>
              </span>

              {/* Formulation Tag */}
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span className="font-medium text-foreground">100% Extrait de Parfum</span>
                <span className="text-muted-foreground hidden sm:inline">&bull; Pure Artisanal Oil</span>
              </span>
            </div>

            {/* Product Title in Royal Cinzel */}
            <h1 className="font-cinzel text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-foreground leading-[1.08]">
              {product.name}
            </h1>

            {/* Short Description */}
            {product.shortDescription && (
              <p className="text-sm sm:text-base text-muted-foreground font-light leading-relaxed">
                {product.shortDescription}
              </p>
            )}

            {/* Longevity & Sillage Micro-Pills */}
            <div className="flex items-center gap-2 pt-1 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-warm/80 dark:bg-white/5 border border-border text-[10.5px] font-medium text-foreground/90">
                <Clock className="w-3 h-3 text-gold-dark dark:text-gold" />
                <span>12+ Hours Lasting</span>
              </span>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-warm/80 dark:bg-white/5 border border-border text-[10.5px] font-medium text-foreground/90">
                <Wind className="w-3 h-3 text-gold-dark dark:text-gold" />
                <span>Intense Royal Sillage</span>
              </span>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/10 text-gold-dark dark:text-gold border border-gold/30 text-[10.5px] font-semibold">
                <Droplets className="w-3 h-3 text-gold" />
                <span>35% Extrait Formulation</span>
              </span>
            </div>
          </div>

          {/* Interactive Variant & Size Selector Component */}
          <VariantSelector
            productId={product.id}
            productName={product.name}
            productSlug={product.slug}
            productImage={primaryImage}
            variants={product.variants.map((v) => ({
              id: v.id,
              sku: v.sku,
              size: v.size,
              price: Number(v.price.toString()),
              compareAtPrice: v.compareAtPrice ? Number(v.compareAtPrice.toString()) : null,
              stockQuantity: v.stockQuantity,
              isAvailable: v.isAvailable,
            }))}
          />

          {/* Luxury Reassurance Badges */}
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3 pt-3 border-t border-border/60">
            <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
              <ShieldCheck className="w-4 h-4 text-gold shrink-0" />
              <span>100% Genuine Artisanal Guarantee</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
              <Truck className="w-4 h-4 text-gold shrink-0" />
              <span>Free Nationwide Delivery</span>
            </div>
          </div>

          {/* Full Formulation Story / Description */}
          {product.description && (
            <div className="pt-4 border-t border-border/60">
              <h3 className="font-cinzel text-base font-semibold text-foreground mb-2">
                About The Fragrance
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground font-light leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 3. CUSTOMER REVIEWS & OLFACTORY TESTIMONIALS */}
      <section className="mt-14 sm:mt-18 pt-10 sm:pt-14 border-t border-border/80">
        {testimonialsSettings.productReviewsEnabled && (
          <ProductReviews
            productId={product.id}
            productSlug={product.slug}
            productName={product.name}
            initialReviews={product.reviews.map((r) => ({
              id: r.id,
              rating: r.rating,
              title: r.title,
              comment: r.comment,
              isVerifiedPurchase: r.isVerifiedPurchase,
              createdAt: r.createdAt.toISOString(),
              user: {
                name: r.user?.name || "Patron of Ameer Perfumes",
              },
            }))}
          />
        )}
      </section>

      {/* 4. COMPLEMENTARY / RELATED CREATIONS */}
      {relatedProducts.length > 0 && (
        <section className="mt-14 sm:mt-18 pt-10 sm:pt-14 border-t border-border/80">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-gold-dark dark:text-gold block mb-1">
                Complementary Compositions
              </span>
              <h2 className="font-cinzel text-2xl sm:text-3xl font-semibold text-foreground">
                You May Also Appreciate
              </h2>
            </div>
            <Link
              href="/shop"
              className="text-xs font-semibold text-foreground hover:text-gold transition-colors uppercase tracking-wider inline-flex items-center gap-1"
            >
              <span>Explore Collection</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {relatedProducts.map((rel) => (
              <ProductCard
                key={rel.id}
                id={rel.id}
                name={rel.name}
                slug={rel.slug}
                brand={rel.brand}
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
