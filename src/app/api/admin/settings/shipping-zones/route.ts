import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { getClientIpFromHeaders } from "@/lib/super-admin-security";
import { verifySuperAdminActionPin } from "@/lib/team-pins";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await requireSuperAdmin();
    const zones = await prisma.shippingZone.findMany({
      orderBy: { rate: "asc" },
    });
    return apiSuccess({ zones });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to fetch shipping zones", "INTERNAL_SERVER_ERROR", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireSuperAdmin();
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

    if (!name || !regions || rate === undefined) {
      return apiError("Name, regions, and courier rate are required.", "BAD_REQUEST", 400);
    }

    const ipAddress = getClientIpFromHeaders(req.headers);
    const userAgent = req.headers.get("user-agent") || undefined;

    const teamActor = await verifySuperAdminActionPin({
      pin: teamPin,
      memberId: teamMemberId,
      sessionUser: admin,
      clientIp: ipAddress,
    });

    const created = await AdminService.createShippingZone({
      name,
      regions,
      rate: parseFloat(rate),
      freeShippingThreshold:
        freeShippingThreshold !== undefined && freeShippingThreshold !== ""
          ? parseFloat(freeShippingThreshold)
          : null,
      estimatedDays: estimatedDays || "2-4 Business Days",
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      adminId: admin.id,
      teamActor,
      ipAddress,
      userAgent,
    });

    return apiSuccess({
      zone: created,
      actor: teamActor,
      message: `Shipping zone "${created.name}" created by ${teamActor.name}.`,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to create shipping zone", "INTERNAL_SERVER_ERROR", 500);
  }
}
