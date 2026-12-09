import { assertAdminPageAccess } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { HeroSlidesManager, type HeroProductOption } from "@/components/admin/hero-slides-manager";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import {
  DEFAULT_HERO_SLIDES,
  normalizeHeroSlides,
  type HeroSlideData,
} from "@/lib/hero-slides";
import { Sliders } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminHeroSlidesPage() {
  await assertAdminPageAccess();

  const [setting, activeProducts] = await Promise.all([
    prisma.storeSetting.findUnique({
      where: { key: "hero_slides" },
    }),
    prisma.product
      .findMany({
        where: { status: "ACTIVE" },
        select: {
          id: true,
          name: true,
          slug: true,
          shortDescription: true,
          images: {
            select: { url: true },
            orderBy: { displayOrder: "asc" },
            take: 1,
          },
          variants: {
            where: { isAvailable: true },
            select: { price: true, compareAtPrice: true },
            orderBy: { price: "asc" },
            take: 1,
          },
        },
        orderBy: { createdAt: "desc" },
      })
      .catch(() => []),
  ]);

  let initialSlides: HeroSlideData[] = DEFAULT_HERO_SLIDES;
  if (setting?.value) {
    try {
      const parsed = JSON.parse(setting.value);
      if (Array.isArray(parsed) && parsed.length > 0) {
        initialSlides = normalizeHeroSlides(parsed as HeroSlideData[]);
      }
    } catch (e) {
      console.error("Failed to parse hero_slides:", e);
    }
  }

  const productOptions: HeroProductOption[] = activeProducts.map((p) => {
    const lowestVariant = p.variants[0];
    const sellingPrice = lowestVariant ? Math.round(Number(lowestVariant.price.toString())) : 0;
    const compareAt = lowestVariant?.compareAtPrice
      ? Math.round(Number(lowestVariant.compareAtPrice.toString()))
      : 0;
    const hasDiscount = compareAt > sellingPrice && sellingPrice > 0;

    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      shortDescription: p.shortDescription || "",
      actualPrice: hasDiscount ? compareAt : sellingPrice,
      discountPrice: hasDiscount ? sellingPrice : 0,
      imageUrl: p.images[0]?.url || "",
    };
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Hero Banners"
        description="Customize homepage showcase slides, perfume titles, actual & discount prices, images, and product links."
        icon={Sliders}
        iconColor="text-indigo-500"
      />
      <HeroSlidesManager initialSlides={initialSlides} products={productOptions} />
    </div>
  );
}
