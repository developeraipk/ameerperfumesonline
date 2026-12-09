import { NextRequest } from "next/server";
import { requireManagerOrAdmin } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { invalidateCatalogCaches } from "@/lib/cache-invalidation";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";

export async function POST(req: NextRequest) {
  try {
    const admin = await requireManagerOrAdmin();
    const body = await req.json();

    const { variantId, quantityChange, reason } = body;

    if (!variantId || quantityChange === undefined || !reason?.trim()) {
      return apiError("variantId, quantityChange, and reason are required.", "BAD_REQUEST", 400);
    }

    const result = await AdminService.adjustStock({
      variantId,
      quantityChange: parseInt(quantityChange, 10),
      reason: reason.trim(),
      adminId: admin.id,
    });
    invalidateCatalogCaches();

    return apiSuccess({
      ...result,
      message: `Stock level adjusted successfully.`,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to adjust inventory", "INTERNAL_SERVER_ERROR", 500);
  }
}
