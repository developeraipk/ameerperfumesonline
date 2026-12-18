import { assertAdminPageAccess } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { DailyOrderAnalytics } from "@/components/admin/daily-order-analytics";

export const dynamic = "force-dynamic";

export default async function DailyReportsPage() {
  // Strictly for Super Admin / Admin executive oversight (enforces Super Admin device OTP gate)
  await assertAdminPageAccess(["SUPER_ADMIN", "ADMIN"], "/admin");

  const initialData = await AdminService.getDailyOrdersReport();

  return (
    <div className="w-full">
      <DailyOrderAnalytics initialData={initialData} />
    </div>
  );
}
