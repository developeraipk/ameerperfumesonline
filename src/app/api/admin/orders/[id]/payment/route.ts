import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { getClientIpFromHeaders } from "@/lib/super-admin-security";
import { verifySuperAdminActionPin } from "@/lib/team-pins";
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

    const { paymentStatus, reason, teamPin, teamMemberId } = body;
    const clientIp = getClientIpFromHeaders(req.headers);
    const userAgent = req.headers.get("user-agent") || undefined;

    const teamActor = await verifySuperAdminActionPin({
      pin: teamPin,
      memberId: teamMemberId,
      sessionUser: admin,
      clientIp,
    });

    const updated = await AdminService.updatePaymentStatus({
      orderId: id,
      paymentStatus: paymentStatus as PaymentStatus,
      reason: typeof reason === "string" ? reason.trim() : undefined,
      adminId: admin.id,
      teamActor,
      ipAddress: clientIp,
      userAgent,
    });

    return apiSuccess({
      order: updated,
      actor: teamActor,
      message:
        paymentStatus === PaymentStatus.FAILED
          ? `Payment rejected by ${teamActor.name}: ${reason || "Verification rejected"}`
          : `Payment status updated to ${paymentStatus} by ${teamActor.name}.`,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to update payment status", "INTERNAL_SERVER_ERROR", 500);
  }
}
