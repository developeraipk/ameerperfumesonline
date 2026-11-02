import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { OrderService } from "@/services/order-service";
import { checkoutQuoteSchema } from "@/lib/validations/checkout";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    const body = await req.json();

    const parsed = checkoutQuoteSchema.safeParse(body);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      }));
      return apiError("Validation failed", "VALIDATION_ERROR", 422, issues);
    }

    const quote = await OrderService.calculateOrderQuote({
      items: parsed.data.items,
      province: parsed.data.province,
      city: parsed.data.city,
      couponCode: parsed.data.couponCode,
      userId: session?.user?.id || null,
    });

    return apiSuccess(quote);
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("Checkout quote error:", error);
    return apiError("Failed to calculate checkout summary", "INTERNAL_SERVER_ERROR", 500);
  }
}
