import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_TESTIMONIALS_SETTINGS,
  TESTIMONIALS_SETTING_KEY,
  TestimonialsSettings,
  normalizeTestimonialsSettings,
} from "@/lib/testimonials";

const getTestimonialsSettingCached = unstable_cache(
  async () => {
    return prisma.storeSetting.findUnique({
      where: { key: TESTIMONIALS_SETTING_KEY },
      select: { value: true },
    });
  },
  ["testimonials-settings-cache"],
  { revalidate: 300, tags: ["store-settings", "testimonials"] }
);

/**
 * Fetches storefront comments/reviews visibility and homepage testimonials settings.
 * Falls back safely to disabled defaults if unset or DB is temporarily unreachable.
 */
export async function getTestimonialsSettings(): Promise<TestimonialsSettings> {
  try {
    const setting = await getTestimonialsSettingCached();
    return normalizeTestimonialsSettings(setting?.value);
  } catch (error) {
    console.error("Failed to load testimonials settings:", error);
    return DEFAULT_TESTIMONIALS_SETTINGS;
  }
}

/**
 * Direct uncached read for admin editing and review submission enforcement.
 */
export async function getTestimonialsSettingsFresh(): Promise<TestimonialsSettings> {
  const setting = await prisma.storeSetting.findUnique({
    where: { key: TESTIMONIALS_SETTING_KEY },
    select: { value: true },
  });
  return normalizeTestimonialsSettings(setting?.value);
}
