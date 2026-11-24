import { assertAdminPageAccess } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { SocialLinksManager } from "@/components/admin/social-links-manager";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Share2 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminSocialLinksPage() {
  await assertAdminPageAccess();

  const settings = await prisma.storeSetting.findMany({
    where: {
      key: {
        in: [
          "social_instagram",
          "social_facebook",
          "social_tiktok",
          "social_youtube",
          "contact_phone",
          "contact_email",
          "contact_address",
          "support_hours",
        ],
      },
    },
  });

  const getVal = (key: string, fallback = "") =>
    settings.find((s) => s.key === key)?.value ?? fallback;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Social & Brand Links"
        description="Update your social media profiles, contact telephone, and email shown in the storefront footer."
        icon={Share2}
        iconColor="text-blue-500"
      />
      <SocialLinksManager
        initialInstagram={getVal("social_instagram", "https://instagram.com/ameerperfumes")}
        initialFacebook={getVal("social_facebook", "https://facebook.com/ameerperfumes")}
        initialTiktok={getVal("social_tiktok", "https://tiktok.com/@ameerperfumes")}
        initialYoutube={getVal("social_youtube", "https://youtube.com/@ameerperfumes")}
        initialPhone={getVal("contact_phone", "+92 310 0988522")}
        initialEmail={getVal("contact_email", "official@ameerperfumespk.com")}
        initialAddress={getVal("contact_address", "Kohat Road, Near Sports Complex, Bannu, KPK, Pakistan")}
        initialHours={getVal("support_hours", "Mon - Sun: 8:00 AM - 5:00 PM PKT (Open 7 Days)")}
      />
    </div>
  );
}
