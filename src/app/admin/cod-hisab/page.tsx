import { assertAdminPageAccess } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { MasterAdminCodHisabView } from "@/components/admin/master-admin-cod-hisab-view";
import { Wallet } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function MasterAdminCodHisabPage() {
  await assertAdminPageAccess(
    ["ORDER_ADMIN", "MANAGER", "ADMIN", "SUPER_ADMIN"],
    "/admin"
  );

  const initialData = await AdminService.getMasterAdminCodHisab({ range: "all" });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="My COD Hisab"
        description="Separate delivery & COD cash record. When you mark COD cash collected, it immediately appears in Super Admin's ledger for verification."
        icon={Wallet}
        iconColor="text-gold"
      />
      <MasterAdminCodHisabView initialData={initialData} />
    </div>
  );
}
