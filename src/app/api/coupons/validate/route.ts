import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { OrderService } from "@/services/order-service";
import { couponValidateSchema } from "@/lib/validations/checkout";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    // Rate limit coupon validation to prevent dictionary brute-force attacks
    const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rl = rateLimit(`coupon:${clientIp}`, 15, 60 * 1000);
    if (!rl.success) {
      return apiError(
        "Too many coupon validation attempts. Please wait a minute before trying again.",
        "RATE_LIMIT_EXCEEDED",
        429
      );
    }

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
