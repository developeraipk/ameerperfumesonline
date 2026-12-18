import { assertAdminPageAccess } from "@/lib/auth-utils";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { SuperAdminAccessManager } from "@/components/admin/super-admin-access-manager";
import {
  getCurrentDeviceTokenHash,
  getPublicTrustedDevices,
  getSuperAdminAlertEmail,
  getSuperAdminSecurityAuditLogs,
} from "@/lib/super-admin-security";
import { ShieldAlert } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminAccessLogsPage() {
  await assertAdminPageAccess(["SUPER_ADMIN"], "/admin");

  const currentTokenHash = await getCurrentDeviceTokenHash();
  const [devices, auditLogs] = await Promise.all([
    getPublicTrustedDevices(currentTokenHash),
    getSuperAdminSecurityAuditLogs(25),
  ]);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Admin Access & Devices"
        description="See who opened the Super Admin portal and remove approved devices to require a fresh email OTP code."
        icon={ShieldAlert}
      />
      <SuperAdminAccessManager
        initialDevices={devices}
        initialAuditLogs={auditLogs}
        alertEmail={getSuperAdminAlertEmail()}
      />
    </div>
  );
}
