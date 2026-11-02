import { AdminService } from "@/services/admin-service";
import { SettingsManager } from "@/components/admin/settings-manager";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const data = await AdminService.getStoreSettings();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-medium tracking-tight text-foreground">
          Store Configuration & Preferences
        </h1>
        <p className="text-xs text-muted-foreground uppercase tracking-wider mt-0.5">
          Pakistani shipping zones, express courier charges, corporate IBFT details, and announcement bars
        </p>
      </div>

      <SettingsManager
        initialSettings={data.settings}
        initialZones={data.shippingZones}
      />
    </div>
  );
}
