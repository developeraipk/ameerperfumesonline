import { requireSuperAdmin } from "@/lib/auth-utils";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const admin = await requireSuperAdmin();

    const [userCount, productCount, variantCount, orderCount] = await Promise.all([
      prisma.user.count(),
      prisma.product.count(),
      prisma.productVariant.count(),
      prisma.order.count(),
    ]);

    return apiSuccess({
      authorizedAdmin: {
        id: admin.id,
        email: admin.email,
        role: admin.role,
      },
      metrics: {
        totalUsers: userCount,
        totalProducts: productCount,
        totalVariants: variantCount,
        totalOrders: orderCount,
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Internal server error", "INTERNAL_SERVER_ERROR", 500);
  }
}
