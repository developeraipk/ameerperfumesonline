import { prisma } from "@/lib/prisma";
import { HeroSlider, HeroSlideData } from "./hero-slider";

export async function HeroSection() {
  let slides: HeroSlideData[] | undefined;

  try {
    const setting = await prisma.storeSetting.findUnique({
      where: { key: "hero_slides" },
    });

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
