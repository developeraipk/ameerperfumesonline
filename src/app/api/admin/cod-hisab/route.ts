import { NextRequest } from "next/server";
import { requireOrderAdminOrAbove } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";

export const dynamic = "force-dynamic";

/**
 * Separate COD accounting strictly for Master Admin's delivery & cash-collection scope.
 * Never exposes PENDING orders or Super Admin online bank/prepaid revenue totals.
 */
export async function GET(req: NextRequest) {
  try {
    await requireOrderAdminOrAbove();
    const { searchParams } = new URL(req.url);
    const range = searchParams.get("range") || "all";
    const startDate = searchParams.get("startDate") || undefined;
    const endDate = searchParams.get("endDate") || undefined;

    const data = await AdminService.getMasterAdminCodHisab({
      range,
      startDate,
      endDate,
    });

    return apiSuccess(data);
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("[MASTER_COD_HISAB_GET] Error:", error);
    return apiError("Failed to load Master Admin COD hisab.", "INTERNAL_SERVER_ERROR", 500);
  }
}
