import { AdminService } from "@/services/admin-service";
import { CouponManager } from "@/components/admin/coupon-manager";

export const dynamic = "force-dynamic";

export default async function AdminCouponsPage() {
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
    startsAt: c.startsAt,
    expiresAt: c.expiresAt,
    isActive: c.isActive,
    _count: c._count,
  }));

  return (
    <div className="space-y-6">
      <CouponManager initialCoupons={formattedCoupons} />
    </div>
  );
}
