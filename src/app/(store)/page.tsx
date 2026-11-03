import { ProductService } from "@/services/product-service";
import { prisma } from "@/lib/prisma";
import { ProductStatus } from "@prisma/client";
import { HeroSection } from "@/components/storefront/hero-section";
import { CollectionGrid } from "@/components/storefront/collection-grid";
import { FeaturedProducts } from "@/components/storefront/featured-products";
import { BrandStory } from "@/components/storefront/brand-story";
import { Testimonials } from "@/components/storefront/testimonials";
import { Newsletter } from "@/components/storefront/newsletter";

export const revalidate = 60; // Revalidate every minute

export default async function HomePage() {
  // Fetch Top 5 Bestsellers (guaranteeing at least 5 items)
  let bestsellersRaw = await ProductService.getBestsellers(5);
  if (bestsellersRaw.length < 5) {
    const existingIds = bestsellersRaw.map((p) => p.id);
    const fallbackProducts = await prisma.product.findMany({
      where: {
        status: ProductStatus.ACTIVE,
        id: { notIn: existingIds },
      },
      include: {
        images: { orderBy: { displayOrder: "asc" } },
        variants: { where: { isAvailable: true }, orderBy: { price: "asc" } },
        categories: { include: { category: true } },
      },
      take: 5 - bestsellersRaw.length,
      orderBy: { createdAt: "desc" },
    });
    bestsellersRaw = [...bestsellersRaw, ...fallbackProducts];
  }

  const featuredRaw = await ProductService.getFeaturedProducts(4);

  // Format products for component props
  const bestsellers = bestsellersRaw.slice(0, 5).map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    brand: p.brand,
    fragranceFamily: p.fragranceFamily,
    shortDescription: p.shortDescription,
    isFeatured: p.isFeatured,
    isBestseller: true, // Display with bestseller badge in this dedicated top 5 section
    images: p.images.map((img) => ({ url: img.url, altText: img.altText })),
    variants: p.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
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
      id: v.id,
      sku: v.sku,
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

      {/* 2. Top 5 Bestseller Perfumes (Placed Directly After Hero Slider) */}
      <FeaturedProducts
        title="Top 5 Best Seller Perfumes"
        subtitle="Pakistan's Most Coveted Artisanal Fragrance Creations"
        badgeText="Top 5 Best Sellers"
        products={bestsellers}
        viewAllHref="/shop"
        maxItems={5}
      />

      {/* 3. Flagship Collections (Men, Women, Unisex) */}
      <CollectionGrid />

      {/* 4. House Story & Heritage */}
      <BrandStory />

      {/* 5. Curated Private Reserves (4 Featured Items) */}
      <FeaturedProducts
        title="Curated Private Reserves"
        subtitle="Artisanal Selections Handcrafted in Limited Batches"
        badgeText="Private Vault"
        products={featured}
        viewAllHref="/shop?sort=featured"
        maxItems={4}
      />

      {/* 6. Connoisseur Impressions */}
      <Testimonials />

      {/* 7. Private Salon Newsletter & Store Perks */}
      <Newsletter />
    </div>
  );
}
