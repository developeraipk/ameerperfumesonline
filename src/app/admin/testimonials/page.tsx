import { assertAdminPageAccess } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { TestimonialsManager } from "@/components/admin/testimonials-manager";
import { getTestimonialsSettingsFresh } from "@/lib/testimonials-server";
import { MessageSquareQuote } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminTestimonialsPage() {
  await assertAdminPageAccess(["SUPER_ADMIN", "ADMIN"], "/admin");

  const [settings, products, reviews] = await Promise.all([
    getTestimonialsSettingsFresh(),
    prisma.product.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true, slug: true },
      orderBy: { name: "asc" },
    }),
    prisma.review.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        product: { select: { id: true, name: true, slug: true } },
        user: { select: { name: true } },
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Comments & Reviews"
        description="Turn homepage comments and product reviews ON or OFF, and add, edit, or delete comments anytime."
        icon={MessageSquareQuote}
        iconColor="text-gold"
      />
      <TestimonialsManager
        initialSettings={settings}
        products={products}
        initialProductReviews={reviews.map((r) => ({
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
        }))}
      />
    </div>
  );
}
