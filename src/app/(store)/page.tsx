import { ProductService } from "@/services/product-service";
import { HeroSection } from "@/components/storefront/hero-section";
import { CollectionGrid } from "@/components/storefront/collection-grid";
import { FeaturedProducts } from "@/components/storefront/featured-products";
import { BrandStory } from "@/components/storefront/brand-story";
import { Testimonials } from "@/components/storefront/testimonials";
import { Newsletter } from "@/components/storefront/newsletter";

export const revalidate = 60; // Revalidate every minute

export default async function HomePage() {
  const [bestsellersRaw, featuredRaw] = await Promise.all([
    ProductService.getBestsellers(4),
    ProductService.getFeaturedProducts(4),
  ]);

  // Format products for component props
  const bestsellers = bestsellersRaw.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    brand: p.brand,
    fragranceFamily: p.fragranceFamily,
    shortDescription: p.shortDescription,
    isFeatured: p.isFeatured,
    isBestseller: p.isBestseller,
    images: p.images.map((img) => ({ url: img.url, altText: img.altText })),
    variants: p.variants.map((v) => ({
      size: v.size,
      price: v.price.toString(),
      compareAtPrice: v.compareAtPrice ? v.compareAtPrice.toString() : null,
      stockQuantity: v.stockQuantity,
    })),
  }));

  const featured = featuredRaw.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    brand: p.brand,
    fragranceFamily: p.fragranceFamily,
    shortDescription: p.shortDescription,
    isFeatured: p.isFeatured,
    isBestseller: p.isBestseller,
    images: p.images.map((img) => ({ url: img.url, altText: img.altText })),
    variants: p.variants.map((v) => ({
      size: v.size,
      price: v.price.toString(),
      compareAtPrice: v.compareAtPrice ? v.compareAtPrice.toString() : null,
      stockQuantity: v.stockQuantity,
    })),
  }));

  return (
    <div className="flex flex-col w-full">
      {/* 1. Hero Showcase with 4-Slide Auto-Slider */}
      <HeroSection />

      {/* 2. Flagship Collections */}
      <CollectionGrid />

      {/* 3. Bestselling Fragrances */}
      <FeaturedProducts
        title="Bestselling Formulations"
        subtitle="The Most Coveted Releases"
        products={bestsellers}
        viewAllHref="/shop?sort=bestseller"
      />

      {/* 4. House Story & Heritage */}
      <BrandStory />

      {/* 5. Featured Extraits */}
      <FeaturedProducts
        title="Curated Private Reserves"
        subtitle="Artisanal Selections"
        products={featured}
        viewAllHref="/shop?sort=featured"
      />

      {/* 6. Connoisseur Impressions */}
      <Testimonials />

      {/* 7. Private Salon Newsletter */}
      <Newsletter />
    </div>
  );
}
