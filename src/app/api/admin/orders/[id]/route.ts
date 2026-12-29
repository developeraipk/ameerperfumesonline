import { NextRequest } from "next/server";
import { requireStaff, requireOrderAdminOrAbove } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { getClientIpFromHeaders } from "@/lib/super-admin-security";
import { verifySuperAdminActionPin, type TeamPinActor } from "@/lib/team-pins";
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

    // Master Admin (any non-SUPER_ADMIN role) can only view confirmed/dispatched/delivered orders (never PENDING or CANCELLED)
    if (admin.role !== "SUPER_ADMIN") {
      const allowed: OrderStatus[] = [
        OrderStatus.CONFIRMED,
        OrderStatus.PROCESSING,
        OrderStatus.SHIPPED,
        OrderStatus.DELIVERED,
        OrderStatus.RETURNED,
      ];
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

    const {
      status,
      trackingNumber,
      internalNotes,
      shippingAddress,
      markAsPaid,
      convertToCod,
      teamPin,
      teamMemberId,
    } = body;

    if ((markAsPaid === true || convertToCod === true) && admin.role !== "SUPER_ADMIN") {
      throw new ForbiddenError(
        "Only Super Admin can verify payments or convert an order to COD."
      );
    }

    // Master Admin (any non-SUPER_ADMIN role) cannot touch unconfirmed PENDING orders or revert to PENDING
    if (admin.role !== "SUPER_ADMIN") {
      const existingOrder = await AdminService.getAdminOrderById(id);
      if (existingOrder.status === OrderStatus.PENDING) {
        throw new ForbiddenError(
          "Pending orders must be verified and confirmed by Super Admin before Master Admin can process them."
        );
      }

      if (status) {
        const allowedTransitions: OrderStatus[] = [
          OrderStatus.CONFIRMED,
          OrderStatus.PROCESSING,
          OrderStatus.SHIPPED,
          OrderStatus.DELIVERED,
          OrderStatus.RETURNED,
        ];
        if (!allowedTransitions.includes(status as OrderStatus)) {
          throw new ForbiddenError(
            "Master Admin can only update confirmed orders through Packaging, Dispatched, Delivered, or Returned."
          );
        }
      }
    }

    const clientIp = getClientIpFromHeaders(req.headers);
    const userAgent = req.headers.get("user-agent") || undefined;

    const needsTeamPin =
      admin.role === "SUPER_ADMIN" &&
      (status === OrderStatus.CONFIRMED ||
        status === OrderStatus.CANCELLED ||
        markAsPaid === true ||
        convertToCod === true);

    let teamActor: TeamPinActor | undefined;
    if (needsTeamPin) {
      teamActor = await verifySuperAdminActionPin({
        pin: teamPin,
        memberId: teamMemberId,
        sessionUser: admin,
        clientIp,
      });
    }

    const updated = await AdminService.updateOrderStatus({
      orderId: id,
      status: status ? (status as OrderStatus) : undefined,
      trackingNumber,
      internalNotes,
      shippingAddress: shippingAddress && typeof shippingAddress === "object" ? shippingAddress : undefined,
      markAsPaid: markAsPaid === true && admin.role === "SUPER_ADMIN",
      convertToCod: convertToCod === true && admin.role === "SUPER_ADMIN",
      adminId: admin.id,
      teamActor,
      ipAddress: clientIp,
      userAgent,
    });

    const byLabel = teamActor ? ` by ${teamActor.name}` : "";

    return apiSuccess({
      order: updated,
      ...(teamActor ? { actor: teamActor } : {}),
      message: shippingAddress
        ? "Delivery address and recipient details updated successfully."
        : convertToCod === true
        ? `Order #${updated.orderNumber} converted to COD${byLabel} and transitioned to ${updated.status}.`
        : markAsPaid === true
        ? `Order #${updated.orderNumber} marked Paid (Rs. 0 due)${byLabel} and transitioned to ${updated.status}.`
        : `Order status transitioned to ${updated.status}${byLabel}.`,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to update order", "INTERNAL_SERVER_ERROR", 500);
  }
}
