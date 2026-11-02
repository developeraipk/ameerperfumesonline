import { NextRequest } from "next/server";
import { requireManagerOrAdmin } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const admin = await requireManagerOrAdmin();
    const { id } = await params;
    const body = await req.json();

    const { isActive } = body;

    const updated = await AdminService.toggleCouponStatus(id, Boolean(isActive), admin.id);

    return apiSuccess({
      coupon: updated,
      message: `Coupon status updated.`,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to update coupon status", "INTERNAL_SERVER_ERROR", 500);
  }
}
