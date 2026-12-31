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

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const admin = await requireSuperAdmin();
    const { id } = await params;
    const body = await req.json();

    const {
      name,
      regions,
      rate,
      freeShippingThreshold,
      estimatedDays,
      isActive,
      teamPin,
      teamMemberId,
    } = body;

    const ipAddress = getClientIpFromHeaders(req.headers);
    const userAgent = req.headers.get("user-agent") || undefined;

    const teamActor = await verifySuperAdminActionPin({
      pin: teamPin,
      memberId: teamMemberId,
      sessionUser: admin,
      clientIp: ipAddress,
    });

    const updated = await AdminService.updateShippingZone({
      zoneId: id,
      name,
      regions,
      rate: rate !== undefined ? parseFloat(rate) : undefined,
      freeShippingThreshold:
        freeShippingThreshold !== undefined
          ? freeShippingThreshold
            ? parseFloat(freeShippingThreshold)
            : null
          : undefined,
      estimatedDays,
      isActive,
      adminId: admin.id,
      teamActor,
      ipAddress,
      userAgent,
    });

    return apiSuccess({
      zone: updated,
      actor: teamActor,
      message: `Shipping zone updated by ${teamActor.name}.`,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to update shipping zone", "INTERNAL_SERVER_ERROR", 500);
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const admin = await requireSuperAdmin();
    const { id } = await params;
    const body = await req.json().catch(() => ({}));

    const ipAddress = getClientIpFromHeaders(req.headers);
    const userAgent = req.headers.get("user-agent") || undefined;

    const teamActor = await verifySuperAdminActionPin({
      pin: body?.teamPin,
      memberId: body?.teamMemberId,
      sessionUser: admin,
      clientIp: ipAddress,
    });

    await AdminService.deleteShippingZone(id, admin.id, {
      teamActor,
      ipAddress,
      userAgent,
    });

    return apiSuccess({
      actor: teamActor,
      message: `Shipping zone deleted by ${teamActor.name}.`,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to delete shipping zone", "INTERNAL_SERVER_ERROR", 500);
  }
}
