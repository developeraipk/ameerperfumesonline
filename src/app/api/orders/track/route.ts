import { NextRequest } from "next/server";
import { OrderService } from "@/services/order-service";
import { orderTrackingSchema } from "@/lib/validations/checkout";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const orderNumber = searchParams.get("orderNumber") || "";
    const phoneOrEmail = searchParams.get("phoneOrEmail") || "";

    const parsed = orderTrackingSchema.safeParse({ orderNumber, phoneOrEmail });
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      }));
      return apiError("Please provide both order reference and contact detail", "VALIDATION_ERROR", 422, issues);
    }

    const order = await OrderService.getOrderByNumber(
      parsed.data.orderNumber,
      parsed.data.phoneOrEmail
    );

    return apiSuccess({ order });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to track order", "INTERNAL_SERVER_ERROR", 500);
  }
}
