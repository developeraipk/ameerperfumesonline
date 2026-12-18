import { requireSuperAdmin } from "@/lib/auth-utils";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import {
  getCurrentDeviceTokenHash,
  getPublicTrustedDevices,
  getSuperAdminAlertEmail,
  getSuperAdminSecurityAuditLogs,
  maskEmailAddress,
} from "@/lib/super-admin-security";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireSuperAdmin();
    const currentTokenHash = await getCurrentDeviceTokenHash();
    const [devices, auditLogs] = await Promise.all([
      getPublicTrustedDevices(currentTokenHash),
      getSuperAdminSecurityAuditLogs(25),
    ]);

    return apiSuccess({
      devices,
      auditLogs,
      alertEmailMasked: maskEmailAddress(getSuperAdminAlertEmail()),
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("[ADMIN_ACCESS_DEVICES_GET] Unexpected error:", error);
    return apiError(
      "Failed to load trusted admin devices.",
      "INTERNAL_SERVER_ERROR",
      500
    );
  }
}
