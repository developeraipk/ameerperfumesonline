import { NextRequest } from "next/server";
import { requireManagerOrAdmin } from "@/lib/auth-utils";
import { ProductService } from "@/services/product-service";
import { invalidateCatalogCaches } from "@/lib/cache-invalidation";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(_req: NextRequest, { params }: RouteParams) {
  try {
    const admin = await requireManagerOrAdmin();
    const { id } = await params;

    const restored = await ProductService.restoreProduct(id, admin.id);
    invalidateCatalogCaches(restored.slug);

    return apiSuccess({
      product: restored,
      message: "Product restored to active status successfully.",
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to restore product", "INTERNAL_SERVER_ERROR", 500);
  }
}
