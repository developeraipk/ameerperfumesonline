import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary-url";

// 1. Man Icon (♂)
function MaleIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="10" cy="14" r="5" />
      <path d="M19 5l-5.4 5.4" />
      <path d="M19 5h-5" />
      <path d="M19 5v5" />
    </svg>
  );
}

// 2. Woman Icon (♀)
function FemaleIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="9" r="5" />
      <path d="M12 14v7" />
      <path d="M9 17.5h6" />
    </svg>
  );
}

// 3. Unisex Icon (♂♀ Combined)
function UnisexIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="7.5" cy="8.5" r="3.5" />
      <path d="M7.5 12v6" />
      <path d="M5 15h5" />
      <circle cx="15.5" cy="15" r="3.5" />
      <path d="M20 7.5l-2.8 2.8" />
      <path d="M20 7.5h-3.5" />
      <path d="M20 7.5v3.5" />
    </svg>
  );
}

export interface GenderCardConfig {
  id: "men" | "women" | "unisex" | string;
  badge: string;
  title: string;
  subnote: string;
  buttonLabel: string;
  imageUrl: string;
  href: string;
}

export interface GenderCollectionsData {
  sectionTitle?: string;
  sectionSubtitle?: string;
  cards: GenderCardConfig[];
}

const LEGACY_COLLECTION_UNSPLASH_IDS = [
  "photo-1523293182086-7651a899d37f",
  "photo-1588405748880-12d1d2a59f75",
  "photo-1594035910387-fea47794261f",
];

export const DEFAULT_GENDER_COLLECTIONS: GenderCollectionsData = {
  sectionTitle: "Men, Women & Unisex",
  sectionSubtitle: "Distinctive Formulations Crafted for Every Character",
  cards: [
    {
      id: "men",
      badge: "Pour Homme",
      title: "Men's Perfumes",
      subnote: "Aged Agarwood · Leather · Spiced Amber",
      buttonLabel: "Shop Men's Perfumes",
      imageUrl: "/images/collections/men.webp",
      href: "/shop?gender=MEN",
    },
    {
      id: "women",
      badge: "Pour Femme",
      title: "Women's Perfumes",
      subnote: "Taif Rose · White Musk · Bourbon Vanilla",
      buttonLabel: "Shop Women's Perfumes",
      imageUrl: "/images/collections/women.webp",
      href: "/shop?gender=WOMEN",
    },
    {
      id: "unisex",
      badge: "L'Unisexe",
      title: "Unisex Perfumes",
      subnote: "Royal Ambergris · Sandalwood · Pure Attars",
      buttonLabel: "Shop Unisex Perfumes",
      imageUrl: "/images/collections/unisex.webp",
      href: "/shop?gender=UNISEX",
    },
  ],
};

/**
 * Replaces empty values or legacy generic Unsplash placeholder URLs with
 * Ameer Perfumes' official branded collection images while preserving custom uploads.
 */
export function resolveCollectionImageUrl(
  cardId: string,
  imageUrl?: string | null
): string {
  const defaultCard = DEFAULT_GENDER_COLLECTIONS.cards.find((c) => c.id === cardId);
  const fallback = defaultCard?.imageUrl || "/images/collections/unisex.webp";
  const trimmed = (imageUrl || "").trim();
  if (!trimmed) return fallback;
  if (
    trimmed.includes("images.unsplash.com") &&
    LEGACY_COLLECTION_UNSPLASH_IDS.some((id) => trimmed.includes(id))
  ) {
    return fallback;
  }
  return trimmed;
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  men: MaleIcon,
  women: FemaleIcon,
  unisex: UnisexIcon,
};

export function CollectionGrid({
  data,
}: {
  data?: GenderCollectionsData | null;
}) {
  const sectionTitle =
    data?.sectionTitle?.trim() || DEFAULT_GENDER_COLLECTIONS.sectionTitle || "Men, Women & Unisex";
  const sectionSubtitle =
    data?.sectionSubtitle?.trim() ||
    DEFAULT_GENDER_COLLECTIONS.sectionSubtitle ||
    "Distinctive Formulations Crafted for Every Character";

  // Merge provided cards with defaults to ensure all 3 gender categories always render reliably
  const cards = DEFAULT_GENDER_COLLECTIONS.cards.map((defaultCard) => {
    const customCard = data?.cards?.find((c) => c.id === defaultCard.id);
    if (!customCard) return defaultCard;
    return {
      ...defaultCard,
      badge: customCard.badge || defaultCard.badge,
      title: customCard.title || defaultCard.title,
      subnote: customCard.subnote || defaultCard.subnote,
      buttonLabel: customCard.buttonLabel || defaultCard.buttonLabel,
      imageUrl: resolveCollectionImageUrl(defaultCard.id, customCard.imageUrl),
      href: customCard.href || defaultCard.href,
    };
  });

  return (
    <section className="py-16 sm:py-20 lg:py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-border/60">
      {/* 1. Clean Minimalist Section Header */}
      <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
        <h2 className="font-cinzel text-3xl sm:text-4xl md:text-5xl font-medium tracking-tight text-foreground">
          {sectionTitle}
        </h2>
        <p className="mt-2 text-sm sm:text-base font-serif italic text-gold-dark dark:text-gold font-normal">
          {sectionSubtitle}
        </p>
      </div>

      {/* 2. Visual, Clean Luxury Gender Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-7 lg:gap-8">
        {cards.map((card) => {
          const IconComponent = ICON_MAP[card.id] || UnisexIcon;

          return (
            <Link
              key={card.id}
              href={card.href}
              className="group relative aspect-[3/4] sm:aspect-[4/5] lg:aspect-[3/4] rounded-2xl sm:rounded-3xl overflow-hidden border border-border/70 dark:border-white/10 hover:border-gold/60 dark:hover:border-gold/50 transition-all duration-500 shadow-none flex flex-col justify-between p-6 sm:p-7 text-white"
            >
              {/* Background Image with Slow Smooth Zoom */}
              <Image
                src={optimizeCloudinaryUrl(card.imageUrl, 800)}
                alt={card.title}
                fill
                loading="lazy"
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
              />

              {/* Ambient Dark Scrim Gradient */}
              <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/30 to-black/10 group-hover:from-black/90 transition-all duration-500 pointer-events-none" />

              {/* Top Pill Tag with Icon */}
              <div className="relative z-10 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/40 backdrop-blur-md border border-white/20 text-white/95 text-[10px] uppercase tracking-[0.2em] font-medium font-serif italic shadow-xs">
                  <IconComponent className="w-3 h-3 text-gold" />
                  <span>{card.badge}</span>
                </span>
              </div>

              {/* Bottom Content: Clean Title, Scent Notes, and Dedicated Action Button */}
              <div className="relative z-10 flex flex-col">
                {/* Grand Title in Royal Cinzel */}
                <h3 className="font-cinzel text-2xl sm:text-3xl font-semibold tracking-wide text-white group-hover:text-gold transition-colors leading-tight">
                  {card.title}
                </h3>

                {/* Single Refined Note Line */}
                <p className="mt-1.5 text-xs text-white/75 font-light tracking-wide line-clamp-2">
                  {card.subnote}
                </p>

                {/* Dedicated Action Button */}
                <div className="mt-4 w-full py-2.5 sm:py-3 px-5 rounded-full bg-white/15 group-hover:bg-gold text-white group-hover:text-charcoal backdrop-blur-md border border-white/20 group-hover:border-gold text-xs uppercase tracking-[0.16em] font-semibold flex items-center justify-center gap-2 transition-all duration-300 shadow-sm active:scale-95">
                  <span>{card.buttonLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
