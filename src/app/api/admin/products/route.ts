import { NextRequest } from "next/server";
import { requireManagerOrAdmin } from "@/lib/auth-utils";
import { ProductService } from "@/services/product-service";
import { invalidateCatalogCaches } from "@/lib/cache-invalidation";
import { productSchema } from "@/lib/validations/product";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import { ProductStatus } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    await requireManagerOrAdmin();

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || undefined;
    const status = (searchParams.get("status") as ProductStatus) || undefined;
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "20", 10);

    const result = await ProductService.getAdminProducts({
      search,
      status,
      page,
      limit,
    });

    return apiSuccess(result);
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to fetch products", "INTERNAL_SERVER_ERROR", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireManagerOrAdmin();
    const body = await req.json();

    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
      return apiError("Validation failed", "VALIDATION_ERROR", 422, issues);
    }

    const product = await ProductService.createProduct(parsed.data, admin.id);
    invalidateCatalogCaches(product.slug);

    return apiSuccess({ product, message: "Product created successfully." }, 201);
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("Product creation error:", error);
    return apiError("Failed to create product", "INTERNAL_SERVER_ERROR", 500);
  }
}
