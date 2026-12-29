import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth-utils";
import { invalidateCatalogCaches } from "@/lib/cache-invalidation";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";

export const dynamic = "force-dynamic";

const createAdminReviewSchema = z.object({
  productId: z.string().trim().min(1, "Please select a perfume."),
  authorName: z.string().trim().min(2, "Customer name must be at least 2 characters.").max(80),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(100).optional(),
  comment: z.string().trim().min(5, "Comment must be at least 5 characters.").max(1000),
  isVerifiedPurchase: z.boolean().optional(),
  isApproved: z.boolean().optional(),
});

function sanitizeText(str: string): string {
  return str
    .replace(/<[^>]*>/g, "")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .trim();
}

export async function GET() {
  try {
    await requireSuperAdmin();

    const reviews = await prisma.review.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        product: { select: { id: true, name: true, slug: true } },
        user: { select: { id: true, name: true, email: true } },
      },
    });

    return apiSuccess({
      reviews: reviews.map((r) => ({
        id: r.id,
        productId: r.productId,
        productName: r.product.name,
        productSlug: r.product.slug,
        authorName: r.user?.name || "Patron of Ameer Perfumes",
        rating: r.rating,
        title: r.title,
        comment: r.comment,
        isVerifiedPurchase: r.isVerifiedPurchase,
        isApproved: r.isApproved,
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("[ADMIN_REVIEWS_GET] Error:", error);
    return apiError("Failed to fetch product reviews.", "INTERNAL_SERVER_ERROR", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireSuperAdmin();

    const body = await req.json();
    const parsed = createAdminReviewSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        parsed.error.issues[0]?.message || "Invalid review details.",
        "VALIDATION_ERROR",
        400
      );
    }

    const product = await prisma.product.findUnique({
      where: { id: parsed.data.productId },
      select: { id: true, name: true, slug: true },
    });

    if (!product) {
      return apiError("Selected perfume was not found.", "NOT_FOUND", 404);
    }

    const cleanAuthorName = sanitizeText(parsed.data.authorName);
    const cleanTitle = parsed.data.title ? sanitizeText(parsed.data.title) : null;
    const cleanComment = sanitizeText(parsed.data.comment);

    if (cleanAuthorName.length < 2 || cleanComment.length < 5) {
      return apiError("Please provide a valid name and comment.", "VALIDATION_ERROR", 400);
    }

    // Dedicated customer display record so the admin account name is never overwritten
    const reviewerEmail = `reviewer_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 8)}@customer.ameerperfumes.pk`;

    const reviewerUser = await prisma.user.create({
      data: {
        email: reviewerEmail,
        name: cleanAuthorName,
        password: null,
        role: "CUSTOMER",
        isActive: true,
      },
      select: { id: true, name: true },
    });

    const created = await prisma.review.create({
      data: {
        productId: product.id,
        userId: reviewerUser.id,
        rating: parsed.data.rating,
        title: cleanTitle || null,
        comment: cleanComment,
        isVerifiedPurchase: parsed.data.isVerifiedPurchase ?? true,
        isApproved: parsed.data.isApproved ?? true,
      },
    });

    invalidateCatalogCaches(product.slug);

    return apiSuccess(
      {
        review: {
          id: created.id,
          productId: product.id,
          productName: product.name,
          productSlug: product.slug,
          authorName: reviewerUser.name || cleanAuthorName,
          rating: created.rating,
          title: created.title,
          comment: created.comment,
          isVerifiedPurchase: created.isVerifiedPurchase,
          isApproved: created.isApproved,
          createdAt: created.createdAt.toISOString(),
        },
        message: "Product review added successfully.",
      },
      201
    );
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("[ADMIN_REVIEWS_POST] Error:", error);
    return apiError("Failed to add product review.", "INTERNAL_SERVER_ERROR", 500);
  }
}
