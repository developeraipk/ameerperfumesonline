import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { HeroSlider, HeroSlideData } from "./hero-slider";

const getHeroSlidesSetting = unstable_cache(
  async () => {
    return prisma.storeSetting.findUnique({
      where: { key: "hero_slides" },
    });
  },
  ["hero-slides-setting-cache"],
  { revalidate: 300, tags: ["store-settings", "hero-slides"] }
);

export async function HeroSection() {
  let slides: HeroSlideData[] | undefined;

  try {
    const setting = await getHeroSlidesSetting();

    if (setting?.value) {
      const parsed = JSON.parse(setting.value);
      if (Array.isArray(parsed) && parsed.length > 0) {
        slides = parsed;
      }
    }
  } catch (error) {
    console.error("Failed to load hero slides from store settings:", error);
  }

  return <HeroSlider initialSlides={slides} />;
}
