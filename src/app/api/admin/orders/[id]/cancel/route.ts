import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { getClientIpFromHeaders } from "@/lib/super-admin-security";
import { verifySuperAdminActionPin } from "@/lib/team-pins";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const admin = await requireSuperAdmin();
    const { id } = await params;
    const body = await req.json();

    const reason = body.reason || "Administrative cancellation";
    const clientIp = getClientIpFromHeaders(req.headers);
    const userAgent = req.headers.get("user-agent") || undefined;

    const teamActor = await verifySuperAdminActionPin({
      pin: body.teamPin,
      memberId: body.teamMemberId,
      sessionUser: admin,
      clientIp,
    });

    const cancelledOrder = await AdminService.cancelOrder({
      orderId: id,
      reason,
      adminId: admin.id,
      teamActor,
      ipAddress: clientIp,
      userAgent,
    });

    return apiSuccess({
      order: cancelledOrder,
      actor: teamActor,
      message: `Order cancelled by ${teamActor.name}. Variant stock has been restored to inventory.`,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to cancel order", "INTERNAL_SERVER_ERROR", 500);
  }
}
