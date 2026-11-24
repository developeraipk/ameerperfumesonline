import { assertAdminPageAccess } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { AnnouncementManager } from "@/components/admin/announcement-manager";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Megaphone } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminAnnouncementsPage() {
  await assertAdminPageAccess();

  const settings = await prisma.storeSetting.findMany({
    where: {
      key: {
        in: [
          "announcement_bar_enabled",
          "announcement_bar_text",
          "announcement_bar_highlight",
          "announcement_bar_link",
        ],
      },
    },
  });

  const getVal = (key: string, fallback = "") =>
    settings.find((s) => s.key === key)?.value ?? fallback;

  const initialEnabled = getVal("announcement_bar_enabled", "true") !== "false";
  const initialText = getVal("announcement_bar_text", "Cash on Delivery available nationwide");
  const initialHighlight = getVal("announcement_bar_highlight", "");
  const initialLink = getVal("announcement_bar_link", "");

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Announcement Bar"
        description="Manage the top announcement bar displayed across all storefront pages."
        icon={Megaphone}
      />
      <AnnouncementManager
        initialEnabled={initialEnabled}
        initialText={initialText}
        initialHighlight={initialHighlight}
        initialLink={initialLink}
      />
    </div>
  );
}
