import { unstable_cache } from "next/cache";
import { ProductService } from "@/services/product-service";
import { prisma } from "@/lib/prisma";
import { ProductStatus } from "@prisma/client";
import { HeroSection } from "@/components/storefront/hero-section";
import { CollectionGrid, GenderCollectionsData } from "@/components/storefront/collection-grid";
import { FeaturedProducts } from "@/components/storefront/featured-products";
import { Testimonials } from "@/components/storefront/testimonials";
import { getTestimonialsSettings } from "@/lib/testimonials-server";

export const dynamic = "force-dynamic";

const getGenderCollectionsSetting = unstable_cache(
  async () => {
    return prisma.storeSetting.findUnique({
      where: { key: "gender_collections" },
    });
  },
  ["gender-collections-setting-cache"],
  { revalidate: 300, tags: ["store-settings", "gender-collections"] }
);

export default async function HomePage() {
  // Fetch Top 5 Bestsellers (guaranteeing at least 5 items)
  let bestsellersRaw: Awaited<ReturnType<typeof ProductService.getBestsellers>> = [];
  try {
    bestsellersRaw = await ProductService.getBestsellers(5);
    if (bestsellersRaw.length < 5) {
      const existingIds = bestsellersRaw.map((p) => p.id);
      const fallbackProducts = await prisma.product.findMany({
        where: {
          status: ProductStatus.ACTIVE,
          id: { notIn: existingIds },
        },
        select: {
          id: true,
          name: true,
          slug: true,
          brand: true,
          shortDescription: true,
          isFeatured: true,
          isBestseller: true,
          images: { select: { url: true, altText: true }, orderBy: { displayOrder: "asc" } },
          variants: {
            where: { isAvailable: true },
            orderBy: { price: "asc" },
            select: { id: true, sku: true, size: true, price: true, compareAtPrice: true, stockQuantity: true },
          },
        },
        take: 5 - bestsellersRaw.length,
        orderBy: { createdAt: "desc" },
      });
      bestsellersRaw = [...bestsellersRaw, ...fallbackProducts];
    }
  } catch (err) {
    console.error("Failed to load homepage bestsellers:", err);
  }

  // Format products for component props
  const bestsellers = bestsellersRaw.slice(0, 5).map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    brand: p.brand,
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

  // Fetch customizable Gender Collections (Men, Women, Unisex) & Testimonials settings
  let genderCollectionsData: GenderCollectionsData | null = null;
  try {
    const genderSetting = await getGenderCollectionsSetting();
    if (genderSetting?.value) {
      genderCollectionsData = JSON.parse(genderSetting.value) as GenderCollectionsData;
    }
  } catch (err) {
    console.error("Failed to load gender collections setting:", err);
  }
  const testimonialsSettings = await getTestimonialsSettings();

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
      <CollectionGrid data={genderCollectionsData} />

      {/* 4. Connoisseur Impressions (Controlled via Admin -> Storefront -> Comments & Reviews) */}
      <Testimonials data={testimonialsSettings} />
    </div>
  );
}
