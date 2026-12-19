import { NextRequest } from "next/server";
import { requireOrderAdminOrAbove } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * Master Admin submits COD cash collected from customer/courier to Super Admin for final verification.
 * Does NOT mark paymentStatus = PAID — Super Admin must confirm receipt.
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const actor = await requireOrderAdminOrAbove();
    const { id } = await params;

    let reference = "";
    try {
      const body = await req.json();
      if (typeof body?.reference === "string") {
        reference = body.reference.trim();
      }
    } catch {
      // Optional body
    }

    const updated = await AdminService.submitCodHandover({
      orderId: id,
      reference: reference || undefined,
      actorId: actor.id,
      actorName: actor.name || actor.email,
    });

    return apiSuccess({
      order: updated,
      message: `Order #${updated.orderNumber}: COD cash submitted to Super Admin for confirmation.`,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("[COD_HANDOVER_SUBMIT] Error:", error);
    return apiError("Failed to submit COD cash handover.", "INTERNAL_SERVER_ERROR", 500);
  }
}
