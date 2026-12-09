export interface HeroSlideData {
  id: number;
  titleLine1: string;
  titleLine2: string;
  description: string;
  cardTitleLine1: string;
  cardTitleLine2: string;
  price: number; // Actual / compare-at price (PKR)
  discountPrice?: number | null; // Optional final discounted price (PKR)
  discountPercentage: number; // Percentage off (synced or legacy)
  badgeText?: string; // Optional top-right badge (defaults to "35% Pure Extrait Oil")
  image: string;
  link: string;
}

export interface HeroSlidePricing {
  actualPrice: number;
  finalPrice: number;
  discountPercentage: number;
  hasDiscount: boolean;
}

export const FALLBACK_HERO_IMAGE = "/images/Ameer.webp";

export const DEFAULT_HERO_SLIDES: HeroSlideData[] = [
  {
    id: 1,
    titleLine1: "OUD",
    titleLine2: "ROYALE",
    description:
      "Aged twenty years in dark cedar vaults. Raw Cambodian agarwood resin infused with wild Taif roses, birch smoke, and aged ambergris. Formulated at 35% Extrait concentration.",
    cardTitleLine1: "OUD",
    cardTitleLine2: "ROYALE",
    price: 6500,
    discountPrice: 5850,
    discountPercentage: 10,
    badgeText: "35% Pure Extrait Oil",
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
    discountPrice: 5220,
    discountPercentage: 10,
    badgeText: "35% Pure Extrait Oil",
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
    discountPrice: 4680,
    discountPercentage: 10,
    badgeText: "35% Pure Extrait Oil",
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
    discountPrice: 6480,
    discountPercentage: 10,
    badgeText: "35% Pure Extrait Oil",
    image:
      "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=1920&q=90",
    link: "/products/sultan-attar",
  },
];

export const PRESET_HERO_SLIDES: Omit<HeroSlideData, "id">[] = [
  {
    titleLine1: "OUDY",
    titleLine2: "IMPERIAL",
    description:
      "A charismatic, spicy nocturnal blend of saffron, Tuscan leather, and dark Indonesian patchouli crafted for enduring regal sillage.",
    cardTitleLine1: "OUDY",
    cardTitleLine2: "IMPERIAL",
    price: 5500,
    discountPrice: 4675,
    discountPercentage: 15,
    badgeText: "35% Pure Extrait Oil",
    image:
      "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=1920&q=90",
    link: "/products/oudy-imperial",
  },
  ...DEFAULT_HERO_SLIDES.slice(0, 3).map((slide) => {
    const { id: _ignored, ...rest } = slide;
    void _ignored;
    return rest;
  }),
];

/**
 * Computes consistent actual vs final discounted pricing for a hero slide.
 * Supports both direct `discountPrice` and legacy percentage-only slides.
 */
export function getHeroSlidePricing(slide: Partial<HeroSlideData>): HeroSlidePricing {
  const rawPrice = Number(slide.price);
  const actualPrice = Number.isFinite(rawPrice) && rawPrice > 0 ? Math.round(rawPrice) : 0;

  if (slide.discountPrice !== undefined && slide.discountPrice !== null) {
    const rawSale = Number(slide.discountPrice);
    const salePrice = Number.isFinite(rawSale) && rawSale > 0 ? Math.round(rawSale) : 0;

    if (salePrice > 0 && actualPrice > 0 && salePrice < actualPrice) {
      const pct = Math.max(1, Math.round(((actualPrice - salePrice) / actualPrice) * 100));
      return {
        actualPrice,
        finalPrice: salePrice,
        discountPercentage: pct,
        hasDiscount: true,
      };
    }

    return {
      actualPrice,
      finalPrice: actualPrice,
      discountPercentage: 0,
      hasDiscount: false,
    };
  }

  const rawPct = Number(slide.discountPercentage);
  const pct =
    Number.isFinite(rawPct) && rawPct > 0 ? Math.min(99, Math.round(rawPct)) : 0;

  if (pct > 0 && actualPrice > 0) {
    const finalPrice = Math.round(actualPrice * (1 - pct / 100));
    return {
      actualPrice,
      finalPrice,
      discountPercentage: pct,
      hasDiscount: finalPrice < actualPrice,
    };
  }

  return {
    actualPrice,
    finalPrice: actualPrice,
    discountPercentage: 0,
    hasDiscount: false,
  };
}

/**
 * Normalizes loaded hero slide JSON so every field has safe runtime defaults.
 */
export function normalizeHeroSlides(slides: HeroSlideData[]): HeroSlideData[] {
  return slides.map((slide, index) => {
    const pricing = getHeroSlidePricing(slide);
    return {
      id: typeof slide.id === "number" && Number.isFinite(slide.id) ? slide.id : index + 1,
      titleLine1: (slide.titleLine1 || "").trim(),
      titleLine2: (slide.titleLine2 || "").trim(),
      description: (slide.description || "").trim(),
      cardTitleLine1: (slide.cardTitleLine1 || slide.titleLine1 || "").trim(),
      cardTitleLine2:
        slide.cardTitleLine2 !== undefined
          ? slide.cardTitleLine2.trim()
          : (slide.titleLine2 || "").trim(),
      price: pricing.actualPrice,
      discountPrice: pricing.hasDiscount ? pricing.finalPrice : 0,
      discountPercentage: pricing.discountPercentage,
      badgeText: slide.badgeText?.trim() || "35% Pure Extrait Oil",
      image: slide.image?.trim() || FALLBACK_HERO_IMAGE,
      link: normalizeSlideLink(slide.link),
    };
  });
}

export function getSafeSlideImageUrl(url: string | undefined | null): string {
  const trimmed = (url || "").trim();
  if (!trimmed) return FALLBACK_HERO_IMAGE;
  if (trimmed.startsWith("/")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return trimmed;
    }
  } catch {
    // invalid URL string
  }
  return FALLBACK_HERO_IMAGE;
}

export function normalizeSlideLink(link: string | undefined | null): string {
  const trimmed = (link || "").trim();
  if (!trimmed) return "/shop";
  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://")
  ) {
    return trimmed;
  }
  return `/${trimmed}`;
}
