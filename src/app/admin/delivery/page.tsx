import { assertAdminPageAccess } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DeliveryManager } from "@/components/admin/delivery-manager";
import { Truck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminDeliveryPage() {
  await assertAdminPageAccess(["SUPER_ADMIN"], "/admin");

  const data = await AdminService.getStoreSettings();

  const formattedZones = data.shippingZones.map((z) => ({
    id: z.id,
    name: z.name,
    regions: z.regions,
    rate: Number(z.rate),
    freeShippingThreshold: z.freeShippingThreshold ? Number(z.freeShippingThreshold) : null,
    estimatedDays: z.estimatedDays,
    isActive: z.isActive,
  }));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Delivery Pricing & Nationwide Campaigns"
        description="Control free delivery all over Pakistan, campaign date schedules, and customized delivery charges for different cities."
        icon={Truck}
        iconColor="text-emerald-500"
      />
      <DeliveryManager
        initialSettings={data.settings}
        initialZones={formattedZones}
      />
    </div>
  );
}
