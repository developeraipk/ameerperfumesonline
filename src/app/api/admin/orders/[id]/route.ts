import { NextRequest } from "next/server";
import { requireStaff, requireOrderAdminOrAbove } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError, ForbiddenError, NotFoundError } from "@/lib/exceptions";
import { OrderStatus } from "@prisma/client";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const admin = await requireStaff();
    const { id } = await params;

    const order = await AdminService.getAdminOrderById(id);

    // Master Admin can only view orders in the confirmed/dispatch pipeline
    if (admin.role !== "SUPER_ADMIN" && admin.role !== "ADMIN") {
      const allowed: OrderStatus[] = [OrderStatus.CONFIRMED, OrderStatus.PROCESSING, OrderStatus.SHIPPED];
      if (!allowed.includes(order.status)) {
        throw new NotFoundError("Order not found or not accessible in dispatch queue.");
      }
    }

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
    const admin = await requireOrderAdminOrAbove();
    const { id } = await params;
    const body = await req.json();

    const { status, trackingNumber, internalNotes, shippingAddress } = body;

    // Master Admin can only transition status between PROCESSING and SHIPPED
    if (admin.role !== "SUPER_ADMIN" && admin.role !== "ADMIN") {
      if (status) {
        const allowedTransitions: OrderStatus[] = [OrderStatus.PROCESSING, OrderStatus.SHIPPED];
        if (!allowedTransitions.includes(status as OrderStatus)) {
          throw new ForbiddenError(
            "Master Admin can only transition orders to In Packaging (PROCESSING) or Dispatched (SHIPPED)."
          );
        }
      }
    }

    const updated = await AdminService.updateOrderStatus({
      orderId: id,
      status: status ? (status as OrderStatus) : undefined,
      trackingNumber,
      internalNotes,
      shippingAddress: shippingAddress && typeof shippingAddress === "object" ? shippingAddress : undefined,
      adminId: admin.id,
    });

    return apiSuccess({
      order: updated,
      message: shippingAddress
        ? "Delivery address and recipient details updated successfully."
        : `Order status transitioned to ${status}.`,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to update order", "INTERNAL_SERVER_ERROR", 500);
  }
}
