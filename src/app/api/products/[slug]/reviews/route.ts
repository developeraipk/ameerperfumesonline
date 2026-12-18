import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { rateLimit } from "@/lib/rate-limit";
import { getTestimonialsSettingsFresh } from "@/lib/testimonials-server";
import { z } from "zod";

const createReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(100).optional(),
  comment: z.string().trim().min(5, "Comment must be at least 5 characters").max(1000),
  authorName: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
  orderNumber: z.string().trim().optional(),
});

function sanitizeText(str: string): string {
  return str
    .replace(/<[^>]*>/g, "") // Strip HTML tags
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "") // Strip control characters
    .trim();
}

export async function POST(
  req: Request,
  props: { params: Promise<{ slug: string }> }
) {
  try {
    const commentsConfig = await getTestimonialsSettingsFresh();
    if (!commentsConfig.productReviewsEnabled) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: "Customer reviews are currently disabled.",
            code: "REVIEWS_DISABLED",
          },
        },
        { status: 403 }
      );
    }

    // 1. Rate limiting to prevent review spam
    const forwarded = req.headers.get("x-forwarded-for");
    const clientIp = forwarded ? forwarded.split(",")[0].trim() : "local";
    const rl = rateLimit(`review:${clientIp}`, 10, 60 * 1000);
    if (!rl.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: "Too many reviews submitted. Please wait a minute.",
            code: "RATE_LIMIT_EXCEEDED",
          },
        },
        { status: 429 }
      );
    }

    const { slug } = await props.params;
    const body = await req.json();
    const parsed = createReviewSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: parsed.error.issues[0]?.message || "Invalid review data",
            code: "VALIDATION_ERROR",
          },
        },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({
      where: { slug },
      select: { id: true, name: true, slug: true },
    });

    if (!product) {
      return NextResponse.json(
        { success: false, error: { message: "Product not found", code: "NOT_FOUND" } },
        { status: 404 }
      );
    }

    const session = await auth();

    // Sanitize user-submitted text against XSS
    const cleanTitle = parsed.data.title ? sanitizeText(parsed.data.title) : null;
    const cleanComment = sanitizeText(parsed.data.comment);
    const cleanAuthorName = sanitizeText(parsed.data.authorName);
    const orderNumber = parsed.data.orderNumber ? sanitizeText(parsed.data.orderNumber) : null;

    let userId = session?.user?.id;
    let isVerifiedPurchase = false;

    // Check if an orderNumber was provided to verify purchase
    if (orderNumber) {
      const order = await prisma.order.findUnique({
        where: { orderNumber },
        include: {
          items: {
            include: {
              variant: true,
            },
          },
          user: true,
        },
      });

      if (order) {
        // Check if this product was in the order
        const hasProduct = order.items.some(
          (item) =>
            item.variant?.productId === product.id ||
            item.productName.toLowerCase().includes(product.name.toLowerCase())
        );

        if (hasProduct) {
          isVerifiedPurchase = true;
          if (order.userId) {
            userId = order.userId;
          }
        }
      }
    }

    // If still not verified, check if logged-in session has an order with this product
    if (!isVerifiedPurchase && session?.user?.id) {
      const orderCount = await prisma.orderItem.count({
        where: {
          variant: { productId: product.id },
          order: {
            userId: session.user.id,
            status: { in: ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] },
          },
        },
      });
      isVerifiedPurchase = orderCount > 0;
    }

    // Ensure we have a valid User record with the exact cleanAuthorName
    if (!userId) {
      // Create a dedicated reviewer profile so the reviewer's real name displays properly
      const guestEmail = `reviewer_${Date.now()}_${Math.random().toString(36).substring(2, 7)}@customer.ameerperfumes.pk`;
      const createdGuest = await prisma.user.create({
        data: {
          email: guestEmail,
          name: cleanAuthorName,
          password: null,
          role: "CUSTOMER",
          isActive: true,
        },
      });
      userId = createdGuest.id;
    } else {
      // If user exists, update their name if it was a default placeholder or empty
      try {
        const existing = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
        if (!existing?.name || existing.name === "Customer" || existing.name === "Guest") {
          await prisma.user.update({
            where: { id: userId },
            data: { name: cleanAuthorName },
          });
        }
      } catch {
        // Ignore update failure
      }
    }

    // Create review - approved by default so customer sees their review instantly
    const review = await prisma.review.create({
      data: {
        productId: product.id,
        userId,
        rating: parsed.data.rating,
        title: cleanTitle,
        comment: cleanComment,
        isVerifiedPurchase,
        isApproved: isVerifiedPurchase,
      },
      include: {
        user: { select: { name: true } },
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        review: {
          ...review,
          user: { name: cleanAuthorName },
        },
      },
      message: isVerifiedPurchase
        ? "Thank you! Your verified fragrance impression has been published."
        : "Thank you! Your fragrance impression has been submitted for moderation.",
    });
  } catch (error: unknown) {
    console.error("Error creating review:", error);
    return NextResponse.json(
      {
        success: false,
        error: { message: "Failed to submit review", code: "INTERNAL_SERVER_ERROR" },
      },
      { status: 500 }
    );
  }
}
