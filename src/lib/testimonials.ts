export const TESTIMONIALS_SETTING_KEY = "testimonials_settings";

export interface TestimonialItem {
  id: string;
  author: string;
  rating: number;
  quote: string;
  badge: string;
  isActive: boolean;
}

export interface TestimonialsSettings {
  /** Controls the "Words of Distinction" marquee/comments section on the homepage. */
  enabled: boolean;
  /** Controls product page Customer Reviews section, post-order review popup, and review submission API. */
  productReviewsEnabled: boolean;
  title: string;
  subtitle: string;
  items: TestimonialItem[];
}

export const DEFAULT_TESTIMONIAL_ITEMS: TestimonialItem[] = [
  {
    id: "default-1",
    author: "Zainab Al-Hussain",
    rating: 5,
    quote: "Oud Royale lasts 18+ hours easily. The finest agarwood in Pakistan.",
    badge: "Verified",
    isActive: true,
  },
  {
    id: "default-2",
    author: "Shahmeer Khan",
    rating: 5,
    quote: "Velvet Amber is pure warmth and sophistication. My everyday signature.",
    badge: "Verified",
    isActive: true,
  },
  {
    id: "default-3",
    author: "Dr. Ayesha Siddiqui",
    rating: 5,
    quote: "The Taif rose note is breathtaking. International niche house quality.",
    badge: "Verified",
    isActive: true,
  },
  {
    id: "default-4",
    author: "Bilal Tariq",
    rating: 5,
    quote: "Lahore Nights has an intoxicating leather and spice trail. Endless compliments.",
    badge: "Verified",
    isActive: true,
  },
  {
    id: "default-5",
    author: "Mariam Nawaz",
    rating: 5,
    quote: "Sultan Attar pure oil is regal and intimate. Zero alcohol, lasting presence.",
    badge: "Verified",
    isActive: true,
  },
  {
    id: "default-6",
    author: "Hamza Rasheed",
    rating: 5,
    quote: "24-hr express delivery in Karachi and the luxury packaging blew me away.",
    badge: "Verified",
    isActive: true,
  },
  {
    id: "default-7",
    author: "Fatima Zahra",
    rating: 5,
    quote: "Imperial Rose is pure poetry. Subtle, regal, and lasts from dawn to dusk.",
    badge: "Verified",
    isActive: true,
  },
  {
    id: "default-8",
    author: "Usman Farooq",
    rating: 5,
    quote: "Exceeded all expectations. Exceptional projection in warm evening weather.",
    badge: "Verified",
    isActive: true,
  },
  {
    id: "default-9",
    author: "Danial Aslam",
    rating: 5,
    quote: "The heavy crystal flacon and atomiser feel like a true international niche house.",
    badge: "Verified",
    isActive: true,
  },
  {
    id: "default-10",
    author: "Sana Mir",
    rating: 5,
    quote: "Incredible sillage and compliment factor. Ordered my second bottle already.",
    badge: "Verified",
    isActive: true,
  },
];

export const DEFAULT_TESTIMONIALS_SETTINGS: TestimonialsSettings = {
  enabled: false,
  productReviewsEnabled: false,
  title: "Words of Distinction",
  subtitle: "Loved by Fragrance Enthusiasts Across Pakistan",
  items: DEFAULT_TESTIMONIAL_ITEMS,
};

function clampRating(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 5;
  return Math.max(1, Math.min(5, Math.round(num)));
}

/**
 * Safely parses and normalizes the stored JSON value for testimonials_settings.
 * Defaults to OFF (enabled: false, productReviewsEnabled: false) when unset.
 */
export function normalizeTestimonialsSettings(
  raw: string | null | undefined
): TestimonialsSettings {
  if (!raw || !raw.trim()) {
    return {
      ...DEFAULT_TESTIMONIALS_SETTINGS,
      items: DEFAULT_TESTIMONIAL_ITEMS.map((item) => ({ ...item })),
    };
  }

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return {
        ...DEFAULT_TESTIMONIALS_SETTINGS,
        items: DEFAULT_TESTIMONIAL_ITEMS.map((item) => ({ ...item })),
      };
    }

    const record = parsed as Record<string, unknown>;
    const rawItems = Array.isArray(record.items) ? record.items : null;

    const items: TestimonialItem[] = rawItems
      ? rawItems
          .filter(
            (entry): entry is Record<string, unknown> =>
              Boolean(entry) && typeof entry === "object"
          )
          .map((entry, idx) => ({
            id:
              typeof entry.id === "string" && entry.id.trim()
                ? entry.id.trim().slice(0, 80)
                : `comment-${idx + 1}`,
            author:
              typeof entry.author === "string"
                ? entry.author.trim().slice(0, 80)
                : "",
            rating: clampRating(entry.rating),
            quote:
              typeof entry.quote === "string"
                ? entry.quote.trim().slice(0, 500)
                : "",
            badge:
              typeof entry.badge === "string"
                ? entry.badge.trim().slice(0, 40)
                : "Verified",
            isActive: entry.isActive !== false,
          }))
          .filter((item) => item.author.length > 0 && item.quote.length > 0)
      : DEFAULT_TESTIMONIAL_ITEMS.map((item) => ({ ...item }));

    return {
      enabled: record.enabled === true,
      productReviewsEnabled: record.productReviewsEnabled === true,
      title:
        typeof record.title === "string" && record.title.trim()
          ? record.title.trim().slice(0, 120)
          : DEFAULT_TESTIMONIALS_SETTINGS.title,
      subtitle:
        typeof record.subtitle === "string" && record.subtitle.trim()
          ? record.subtitle.trim().slice(0, 200)
          : DEFAULT_TESTIMONIALS_SETTINGS.subtitle,
      items,
    };
  } catch {
    return {
      ...DEFAULT_TESTIMONIALS_SETTINGS,
      items: DEFAULT_TESTIMONIAL_ITEMS.map((item) => ({ ...item })),
    };
  }
}
