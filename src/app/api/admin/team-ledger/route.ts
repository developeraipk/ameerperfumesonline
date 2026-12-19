import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await requireSuperAdmin();
    const { searchParams } = new URL(req.url);
    const range = searchParams.get("range") || "all";
    const startDate = searchParams.get("startDate") || undefined;
    const endDate = searchParams.get("endDate") || undefined;

    const data = await AdminService.getTeamLedgerReport({
      range,
      startDate,
      endDate,
    });

    return apiSuccess(data);
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("[TEAM_LEDGER_GET] Error:", error);
    return apiError("Failed to load accounts & COD ledger.", "INTERNAL_SERVER_ERROR", 500);
  }
}
