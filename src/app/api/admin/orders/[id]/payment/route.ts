import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import { PaymentStatus } from "@prisma/client";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const admin = await requireSuperAdmin();
    const { id } = await params;
    const body = await req.json();

    const { paymentStatus, reason } = body;

    const updated = await AdminService.updatePaymentStatus({
      orderId: id,
      paymentStatus: paymentStatus as PaymentStatus,
      reason: typeof reason === "string" ? reason.trim() : undefined,
      adminId: admin.id,
    });

    return apiSuccess({
      order: updated,
      message:
        paymentStatus === PaymentStatus.FAILED
          ? `Payment rejected: ${reason || "Verification rejected"}`
          : `Payment status updated to ${paymentStatus}.`,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to update payment status", "INTERNAL_SERVER_ERROR", 500);
  }
}
