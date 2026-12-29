import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth-utils";
import { invalidateCatalogCaches } from "@/lib/cache-invalidation";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";

export const dynamic = "force-dynamic";

const updateReviewSchema = z.object({
  isApproved: z.boolean().optional(),
  isVerifiedPurchase: z.boolean().optional(),
  rating: z.number().int().min(1).max(5).optional(),
  title: z.string().trim().max(100).nullable().optional(),
  comment: z.string().trim().min(5).max(1000).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireSuperAdmin();
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateReviewSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        parsed.error.issues[0]?.message || "Invalid update payload.",
        "VALIDATION_ERROR",
        400
      );
    }

    const existing = await prisma.review.findUnique({
      where: { id },
      include: { product: { select: { slug: true, name: true } } },
    });

    if (!existing) {
      return apiError("Review not found.", "NOT_FOUND", 404);
    }

    const updated = await prisma.review.update({
      where: { id },
      data: {
        ...(parsed.data.isApproved !== undefined
          ? { isApproved: parsed.data.isApproved }
          : {}),
        ...(parsed.data.isVerifiedPurchase !== undefined
          ? { isVerifiedPurchase: parsed.data.isVerifiedPurchase }
          : {}),
        ...(parsed.data.rating !== undefined ? { rating: parsed.data.rating } : {}),
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.comment !== undefined ? { comment: parsed.data.comment } : {}),
      },
      include: { user: { select: { name: true } } },
    });

    invalidateCatalogCaches(existing.product.slug);

    return apiSuccess({
      review: {
        id: updated.id,
        productId: updated.productId,
        productName: existing.product.name,
        productSlug: existing.product.slug,
        authorName: updated.user?.name || "Patron of Ameer Perfumes",
        rating: updated.rating,
        title: updated.title,
        comment: updated.comment,
        isVerifiedPurchase: updated.isVerifiedPurchase,
        isApproved: updated.isApproved,
        createdAt: updated.createdAt.toISOString(),
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("[ADMIN_REVIEWS_PATCH] Error:", error);
    return apiError("Failed to update review.", "INTERNAL_SERVER_ERROR", 500);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireSuperAdmin();
    const { id } = await context.params;

    const existing = await prisma.review.findUnique({
      where: { id },
      include: { product: { select: { slug: true } } },
    });

    if (!existing) {
      return apiError("Review not found.", "NOT_FOUND", 404);
    }

    await prisma.review.delete({ where: { id } });
    invalidateCatalogCaches(existing.product.slug);

    return apiSuccess({ deletedId: id, message: "Review deleted successfully." });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("[ADMIN_REVIEWS_DELETE] Error:", error);
    return apiError("Failed to delete review.", "INTERNAL_SERVER_ERROR", 500);
  }
}
