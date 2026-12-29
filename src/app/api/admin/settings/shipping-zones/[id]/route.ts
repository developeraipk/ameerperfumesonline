import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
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

    const { name, regions, rate, freeShippingThreshold, estimatedDays, isActive } = body;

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
    });

    return apiSuccess({
      zone: updated,
      message: `Shipping zone updated.`,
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

    await AdminService.deleteShippingZone(id, admin.id);

    return apiSuccess({
      message: `Shipping zone deleted successfully.`,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to delete shipping zone", "INTERNAL_SERVER_ERROR", 500);
  }
}
