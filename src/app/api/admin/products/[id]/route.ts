import { NextRequest } from "next/server";
import { requireManagerOrAdmin } from "@/lib/auth-utils";
import { ProductService } from "@/services/product-service";
import { invalidateCatalogCaches } from "@/lib/cache-invalidation";
import { productSchema } from "@/lib/validations/product";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    await requireManagerOrAdmin();
    const { id } = await params;

    const product = await ProductService.getProductById(id);
    if (!product) {
      return apiError("Product not found", "NOT_FOUND", 404);
    }

    return apiSuccess({ product });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to fetch product", "INTERNAL_SERVER_ERROR", 500);
  }
}

export async function PUT(req: NextRequest, { params }: RouteParams) {
  try {
    const admin = await requireManagerOrAdmin();
    const { id } = await params;
    const body = await req.json();

    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      }));
      return apiError("Validation failed", "VALIDATION_ERROR", 422, issues);
    }

    const updatedProduct = await ProductService.updateProduct(id, parsed.data, admin.id);
    invalidateCatalogCaches(updatedProduct.slug);

    return apiSuccess({
      product: updatedProduct,
      message: "Product updated successfully.",
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("Product update error:", error);
    return apiError("Failed to update product", "INTERNAL_SERVER_ERROR", 500);
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const admin = await requireManagerOrAdmin();
    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const permanent = searchParams.get("permanent") === "true";

    if (permanent) {
      const deleted = await ProductService.deleteProductPermanently(id, admin.id);
      invalidateCatalogCaches(deleted.slug);
      return apiSuccess({
        product: deleted,
        message: "Product formulation permanently deleted.",
      });
    }

    const archived = await ProductService.archiveProduct(id, admin.id);
    invalidateCatalogCaches(archived.slug);

    return apiSuccess({
      product: archived,
      message: "Product archived successfully. Historical orders remain intact.",
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to delete product", "INTERNAL_SERVER_ERROR", 500);
  }
}
