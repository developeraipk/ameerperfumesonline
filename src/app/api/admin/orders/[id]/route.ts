import { NextRequest } from "next/server";
import { requireStaff } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import { OrderStatus } from "@prisma/client";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    await requireStaff();
    const { id } = await params;

    const order = await AdminService.getAdminOrderById(id);
    return apiSuccess({ order });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to fetch order", "INTERNAL_SERVER_ERROR", 500);
  }
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const admin = await requireStaff();
    const { id } = await params;
    const body = await req.json();

    const { status, trackingNumber, internalNotes } = body;

    const updated = await AdminService.updateOrderStatus({
      orderId: id,
      status: status as OrderStatus,
      trackingNumber,
      internalNotes,
      adminId: admin.id,
    });

    return apiSuccess({
      order: updated,
      message: `Order status transitioned to ${status}.`,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to update order status", "INTERNAL_SERVER_ERROR", 500);
  }
}
