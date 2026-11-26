import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { PromoPopupClient } from "./promo-popup-client";

const getPromoPopupSettings = unstable_cache(
  async () => {
    return prisma.storeSetting.findMany({
      where: {
        key: {
          in: [
            "promo_popup_enabled",
            "promo_popup_badge",
            "promo_popup_title",
            "promo_popup_discount_tag",
            "promo_popup_message",
            "promo_popup_coupon",
            "promo_popup_btn_text",
            "promo_popup_link",
            "promo_popup_footnote",
            "promo_popup_delay",
            "promo_popup_image",
          ],
        },
      },
    });
  },
  ["promo-popup-settings-cache"],
  { revalidate: 300, tags: ["store-settings", "promo-popup"] }
);

export async function PromoPopup() {
  let enabled = false;
  let badge = "11.11 EXCLUSIVE EVENT";
  let title = "11.11 Fragrance Event";
  let discountTag = "Flat 20% Off Storewide";
  let message =
    "Celebrate 11.11 with exclusive privileges across our signature Extrait de Parfum creations. Hand-blended with pure oils and complimentary nationwide delivery.";
  let coupon = "1111SALE";
  let btnText = "Shop 11.11 Deals";
  let link = "/shop";
  let footnote = "Complimentary nationwide express delivery on orders over Rs. 2,500";
  let delay = 2;
  let image: string | null = null;

  try {
    const settings = await getPromoPopupSettings();

    const getVal = (key: string, fallback: string) =>
      settings.find((s) => s.key === key)?.value ?? fallback;

    enabled = getVal("promo_popup_enabled", "false") === "true";
    badge = getVal("promo_popup_badge", badge);
    title = getVal("promo_popup_title", title);
    discountTag = getVal("promo_popup_discount_tag", discountTag);
    message = getVal("promo_popup_message", message);
    coupon = getVal("promo_popup_coupon", coupon);
    btnText = getVal("promo_popup_btn_text", btnText);
    link = getVal("promo_popup_link", link);
    footnote = getVal("promo_popup_footnote", footnote);
    delay = Math.max(1, Number(getVal("promo_popup_delay", "2")) || 2);
    const rawImage = getVal("promo_popup_image", "");
    image = rawImage.trim() ? rawImage.trim() : null;
  } catch (error) {
    console.error("Failed to load promo popup settings:", error);
  }

  if (!enabled) {
    return null;
  }

  return (
    <PromoPopupClient
      badge={badge}
      title={title}
      discountTag={discountTag}
      message={message}
      coupon={coupon}
      btnText={btnText}
      link={link}
      footnote={footnote}
      delay={delay}
      image={image}
    />
  );
}
