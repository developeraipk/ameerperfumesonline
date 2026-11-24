import { assertAdminPageAccess } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { PromoManager } from "@/components/admin/promo-manager";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Sparkles } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminPromosPage() {
  await assertAdminPageAccess();

  const settings = await prisma.storeSetting.findMany({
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

  const getVal = (key: string, fallback = "") =>
    settings.find((s) => s.key === key)?.value ?? fallback;

  const initialEnabled = getVal("promo_popup_enabled", "false") === "true";
  const initialBadge = getVal("promo_popup_badge", "11.11 EXCLUSIVE EVENT");
  const initialTitle = getVal("promo_popup_title", "11.11 Fragrance Event");
  const initialDiscountTag = getVal("promo_popup_discount_tag", "Flat 20% Off Storewide");
  const initialMessage = getVal(
    "promo_popup_message",
    "Celebrate 11.11 with exclusive privileges across our signature Extrait de Parfum creations. Hand-blended with pure oils and complimentary nationwide delivery."
  );
  const initialCoupon = getVal("promo_popup_coupon", "1111SALE");
  const initialBtnText = getVal("promo_popup_btn_text", "Shop 11.11 Deals");
  const initialLink = getVal("promo_popup_link", "/shop");
  const initialFootnote = getVal(
    "promo_popup_footnote",
    "Complimentary nationwide express delivery on orders over Rs. 2,500"
  );
  const initialDelay = Math.max(1, Number(getVal("promo_popup_delay", "2")) || 2);
  const initialImage = getVal("promo_popup_image", "");

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Sale & Promo Popup"
        description="Launch and manage seasonal campaigns like 11.11 Mega Sale, Eid Offers, or Welcome Privileges."
        icon={Sparkles}
        iconColor="text-purple-500"
      />

      <PromoManager
        initialEnabled={initialEnabled}
        initialBadge={initialBadge}
        initialTitle={initialTitle}
        initialDiscountTag={initialDiscountTag}
        initialMessage={initialMessage}
        initialCoupon={initialCoupon}
        initialBtnText={initialBtnText}
        initialLink={initialLink}
        initialFootnote={initialFootnote}
        initialDelay={initialDelay}
        initialImage={initialImage}
      />
    </div>
  );
}
