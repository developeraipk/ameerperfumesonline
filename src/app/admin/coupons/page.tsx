import { AdminService } from "@/services/admin-service";
import { assertAdminPageAccess } from "@/lib/auth-utils";
import { CouponManager } from "@/components/admin/coupon-manager";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Tag } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminCouponsPage() {
  await assertAdminPageAccess();

  const coupons = await AdminService.getAdminCoupons();

  const formattedCoupons = coupons.map((c) => ({
    id: c.id,
    code: c.code,
    description: c.description,
    discountType: c.discountType,
    discountValue: Number(c.discountValue),
    minOrderAmount: Number(c.minOrderAmount),
    maxDiscountAmount: c.maxDiscountAmount ? Number(c.maxDiscountAmount) : null,
    usageLimit: c.usageLimit,
    perUserLimit: c.perUserLimit,
    usageCount: c.usageCount,
    startsAt: c.startsAt instanceof Date ? c.startsAt.toISOString() : String(c.startsAt),
    expiresAt: c.expiresAt instanceof Date ? c.expiresAt.toISOString() : String(c.expiresAt),
    isActive: c.isActive,
    _count: c._count,
  }));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Coupons & Discounts"
        description="Create and manage promotional discount codes, validity periods, and usage limits."
        icon={Tag}
        iconColor="text-orange-500"
      />
      <CouponManager initialCoupons={formattedCoupons} />
    </div>
  );
}
