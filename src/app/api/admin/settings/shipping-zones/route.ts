import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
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

    const { name, regions, rate, freeShippingThreshold, estimatedDays, isActive } = body;

    if (!name || !regions || rate === undefined) {
      return apiError("Name, regions, and courier rate are required.", "BAD_REQUEST", 400);
    }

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
    });

    return apiSuccess({
      zone: created,
      message: `Shipping zone "${created.name}" created successfully.`,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to create shipping zone", "INTERNAL_SERVER_ERROR", 500);
  }
}
