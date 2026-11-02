import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { OrderService } from "@/services/order-service";
import { couponValidateSchema } from "@/lib/validations/checkout";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    const body = await req.json();

    const parsed = couponValidateSchema.safeParse(body);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      }));
      return apiError("Validation failed", "VALIDATION_ERROR", 422, issues);
    }

    const result = await OrderService.validateCouponCode(
      parsed.data.code,
      parsed.data.subtotal,
      session?.user?.id || undefined
    );

    return apiSuccess({
      coupon: result,
      message: `Coupon "${result.code}" applied: Rs. ${result.discountAmount.toLocaleString()} saved.`,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to validate coupon code", "INTERNAL_SERVER_ERROR", 500);
  }
}
