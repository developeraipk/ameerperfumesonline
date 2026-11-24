import { assertAdminPageAccess } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { HeroSlidesManager } from "@/components/admin/hero-slides-manager";
import { HeroSlideData } from "@/components/storefront/hero-slider";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Sliders } from "lucide-react";

export const dynamic = "force-dynamic";

const DEFAULT_SLIDES: HeroSlideData[] = [
  {
    id: 1,
    titleLine1: "OUD",
    titleLine2: "ROYALE",
    description:
      "Aged twenty years in dark cedar vaults. Raw Cambodian agarwood resin infused with wild Taif roses, birch smoke, and aged ambergris. Formulated at 35% Extrait concentration.",
    cardTitleLine1: "OUD",
    cardTitleLine2: "ROYALE",
    price: 6500,
    discountPercentage: 10,
    image:
      "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1920&q=90",
    link: "/products/oud-royale",
  },
  {
    id: 2,
    titleLine1: "IMPERIAL",
    titleLine2: "ROSE",
    description:
      "Hand-gathered at dawn in the misty mountain terraces of Taif. Velvety damask rose absolute steeped with precious Kashmiri saffron, white musk, and creamy Mysore sandalwood.",
    cardTitleLine1: "IMPERIAL",
    cardTitleLine2: "ROSE",
    price: 5800,
    discountPercentage: 10,
    image:
      "https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=1920&q=90",
    link: "/products/imperial-rose",
  },
  {
    id: 3,
    titleLine1: "VELVET",
    titleLine2: "AMBER",
    description:
      "A magnetic nocturnal masterpiece of balsamic golden Madagascar amber resin, smoked Bourbon vanilla pods, and roasted tonka bean for enduring sillage in winter chills.",
    cardTitleLine1: "VELVET",
    cardTitleLine2: "AMBER",
    price: 5200,
    discountPercentage: 10,
    image:
      "https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?auto=format&fit=crop&w=1920&q=90",
    link: "/products/velvet-amber",
  },
  {
    id: 4,
    titleLine1: "SULTAN",
    titleLine2: "ATTAR",
    description:
      "Traditional pure concentrated perfume oil hand-poured into heavy faceted crystal flacons. Zero alcohol formulation delivering an intimate, aristocratic presence.",
    cardTitleLine1: "SULTAN",
    cardTitleLine2: "ATTAR",
    price: 7200,
    discountPercentage: 10,
    image:
      "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=1920&q=90",
    link: "/products/sultan-attar",
  },
];

export default async function AdminHeroSlidesPage() {
  await assertAdminPageAccess();

  const setting = await prisma.storeSetting.findUnique({
    where: { key: "hero_slides" },
  });

  let initialSlides: HeroSlideData[] = DEFAULT_SLIDES;
  if (setting?.value) {
    try {
      const parsed = JSON.parse(setting.value);
      if (Array.isArray(parsed) && parsed.length > 0) {
        initialSlides = parsed;
      }
    } catch (e) {
      console.error("Failed to parse hero_slides:", e);
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Hero Banners"
        description="Customize homepage showcase slides, headlines, fragrance stories, and product links."
        icon={Sliders}
        iconColor="text-indigo-500"
      />
      <HeroSlidesManager initialSlides={initialSlides} />
    </div>
  );
}
