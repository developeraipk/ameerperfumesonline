import { NextRequest } from "next/server";
import { requireManagerOrAdmin } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const admin = await requireManagerOrAdmin();
    const { id } = await params;
    const body = await req.json();

    const reason = body.reason || "Administrative cancellation";

    const cancelledOrder = await AdminService.cancelOrder({
      orderId: id,
      reason,
      adminId: admin.id,
    });

    return apiSuccess({
      order: cancelledOrder,
      message: "Order cancelled successfully. Variant stock has been restored to inventory.",
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to cancel order", "INTERNAL_SERVER_ERROR", 500);
  }
}
