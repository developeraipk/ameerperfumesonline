import { NextRequest } from "next/server";
import { requireStaff } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import { OrderStatus, PaymentStatus, PaymentMethod } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    const staff = await requireStaff();

    const { searchParams } = new URL(req.url);
    const status = (searchParams.get("status") as OrderStatus) || undefined;
    const paymentStatus = (searchParams.get("paymentStatus") as PaymentStatus) || undefined;
    const paymentMethod = (searchParams.get("paymentMethod") as PaymentMethod) || undefined;
    const search = searchParams.get("search") || undefined;
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "20", 10);

    const result = await AdminService.getAdminOrders({
      status,
      paymentStatus,
      paymentMethod,
      search,
      page,
      limit,
      userRole: staff.role,
    });

    return apiSuccess(result);
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to fetch orders", "INTERNAL_SERVER_ERROR", 500);
  }
}
