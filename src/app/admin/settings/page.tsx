import { AdminService } from "@/services/admin-service";
import { assertAdminPageAccess } from "@/lib/auth-utils";
import { SettingsManager } from "@/components/admin/settings-manager";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Settings } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await assertAdminPageAccess();

  const data = await AdminService.getStoreSettings({ includeZones: false });
  const initialSettings = data.settings.map((s) => ({
    id: s.id,
    key: s.key,
    value: s.value,
    description: s.description,
  }));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Store Settings"
        description="Configure advance payment accounts, mobile wallets, and boutique contact information."
        icon={Settings}
      />
      <SettingsManager initialSettings={initialSettings} />
    </div>
  );
}
