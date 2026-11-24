import { assertAdminPageAccess } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { GenderCollectionsManager } from "@/components/admin/gender-collections-manager";
import {
  DEFAULT_GENDER_COLLECTIONS,
  GenderCollectionsData,
} from "@/components/storefront/collection-grid";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Sparkles } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminGenderCollectionsPage() {
  await assertAdminPageAccess();

  const setting = await prisma.storeSetting.findUnique({
    where: { key: "gender_collections" },
  });

  let initialData: GenderCollectionsData = DEFAULT_GENDER_COLLECTIONS;
  if (setting?.value) {
    try {
      const parsed = JSON.parse(setting.value);
      if (parsed && Array.isArray(parsed.cards)) {
        initialData = parsed;
      }
    } catch (e) {
      console.error("Failed to parse gender_collections:", e);
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Gender Collections"
        description="Control the Men, Women &amp; Unisex homepage perfume showcases, bottle photography, scent notes, and navigation links."
        icon={Sparkles}
        iconColor="text-gold"
      />
      <GenderCollectionsManager initialData={initialData} />
    </div>
  );
}
