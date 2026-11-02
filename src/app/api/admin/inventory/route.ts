import { NextRequest } from "next/server";
import { requireStaff } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";

export async function GET(req: NextRequest) {
  try {
    await requireStaff();

    const { searchParams } = new URL(req.url);
    const variantId = searchParams.get("variantId") || undefined;
    const limit = parseInt(searchParams.get("limit") || "50", 10);

    const [variants, movements] = await Promise.all([
      AdminService.getInventoryVariants(),
      AdminService.getInventoryMovements(limit, variantId),
    ]);

    return apiSuccess({ variants, movements });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to fetch inventory data", "INTERNAL_SERVER_ERROR", 500);
  }
}
