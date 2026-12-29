import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { getClientIpFromHeaders } from "@/lib/super-admin-security";
import { verifySuperAdminActionPin } from "@/lib/team-pins";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";

export const dynamic = "force-dynamic";

/**
 * Strictly Super Admin endpoint to finalize COD cash received from Master Admin (single or batch)
 * OR return a submitted COD handover back to Master Admin with a reason.
 */
export async function POST(req: NextRequest) {
  try {
    const admin = await requireSuperAdmin();
    const body = await req.json();
    const action = body?.action === "return" ? "return" : "confirm";
    const clientIp = getClientIpFromHeaders(req.headers);
    const userAgent = req.headers.get("user-agent") || undefined;

    const teamActor = await verifySuperAdminActionPin({
      pin: body?.teamPin,
      memberId: body?.teamMemberId,
      sessionUser: admin,
      clientIp,
    });

    if (action === "return") {
      const orderId = typeof body?.orderId === "string" ? body.orderId : "";
      const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
      if (!orderId) {
        return apiError("orderId is required.", "BAD_REQUEST", 400);
      }

      const updated = await AdminService.returnCodHandoverToMaster({
        orderId,
        reason,
        adminId: admin.id,
        adminName: admin.name || admin.email,
        teamActor,
        ipAddress: clientIp,
        userAgent,
      });

      return apiSuccess({
        order: updated,
        actor: teamActor,
        message: `Order #${updated.orderNumber} returned to Master Admin by ${teamActor.name}.`,
      });
    }

    const orderIds = Array.isArray(body?.orderIds)
      ? body.orderIds.filter((x: unknown): x is string => typeof x === "string")
      : typeof body?.orderId === "string"
      ? [body.orderId]
      : [];

    const note = typeof body?.note === "string" ? body.note.trim() : undefined;

    const result = await AdminService.confirmCodReceivedBySuperAdmin({
      orderIds,
      note,
      adminId: admin.id,
      adminName: admin.name || admin.email,
      teamActor,
      ipAddress: clientIp,
      userAgent,
    });

    return apiSuccess({
      ...result,
      actor: teamActor,
      message: `${result.count} COD order${result.count === 1 ? "" : "s"} verified as cash received (PAID) by ${teamActor.name}.`,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("[COD_HANDOVER_CONFIRM] Error:", error);
    return apiError("Failed to process COD handover confirmation.", "INTERNAL_SERVER_ERROR", 500);
  }
}
