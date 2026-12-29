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
    const date = searchParams.get("date") || undefined;
    const startDate = searchParams.get("startDate") || undefined;
    const endDate = searchParams.get("endDate") || undefined;
    const mode = (searchParams.get("mode") as "single" | "range" | "all") || undefined;

    const data = await AdminService.getDailyOrdersReport({
      date,
      startDate,
      endDate,
      mode,
    });

    return apiSuccess(data);
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("Failed to fetch daily orders report:", error);
    return apiError("Failed to fetch daily orders report", "INTERNAL_SERVER_ERROR", 500);
  }
}
