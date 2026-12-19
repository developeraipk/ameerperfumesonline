import { assertAdminPageAccess } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { TeamLedgerView } from "@/components/admin/team-ledger-view";
import { Wallet } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminTeamLedgerPage() {
  await assertAdminPageAccess(["SUPER_ADMIN"], "/admin");
  const initialData = await AdminService.getTeamLedgerReport({ range: "all" });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Accounts & COD Ledger"
        description="Complete 2-team financial record: Super Admin prepaid bank receipts, Master Admin COD handovers, and verified COD settlements."
        icon={Wallet}
        iconColor="text-gold"
      />
      <TeamLedgerView initialData={initialData} />
    </div>
  );
}
