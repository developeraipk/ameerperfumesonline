import { NextRequest } from "next/server";
import { requireStaff } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    await requireStaff();
    const { id } = await params;

    const customer = await AdminService.getAdminCustomerById(id);
    return apiSuccess({ customer });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to fetch customer profile", "INTERNAL_SERVER_ERROR", 500);
  }
}
