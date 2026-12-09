import { NextRequest } from "next/server";
import { requireManagerOrAdmin } from "@/lib/auth-utils";
import { ProductService } from "@/services/product-service";
import { invalidateCatalogCaches } from "@/lib/cache-invalidation";
import { categorySchema } from "@/lib/validations/product";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";

export async function GET() {
  try {
    await requireManagerOrAdmin();
    const categories = await ProductService.getAllAdminCategories();
    return apiSuccess({ categories });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to fetch categories", "INTERNAL_SERVER_ERROR", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireManagerOrAdmin();
    const body = await req.json();

    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      }));
      return apiError("Validation failed", "VALIDATION_ERROR", 422, issues);
    }

    const category = await ProductService.createCategory(parsed.data);
    invalidateCatalogCaches();

    return apiSuccess({ category, message: "Category created successfully." }, 201);
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to create category", "INTERNAL_SERVER_ERROR", 500);
  }
}
