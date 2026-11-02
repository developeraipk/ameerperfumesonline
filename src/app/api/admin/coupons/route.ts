import { NextRequest } from "next/server";
import { requireManagerOrAdmin } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import { CouponType } from "@prisma/client";

export async function GET() {
  try {
    await requireManagerOrAdmin();
    const coupons = await AdminService.getAdminCoupons();
    return apiSuccess({ coupons });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to fetch coupons", "INTERNAL_SERVER_ERROR", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireManagerOrAdmin();
    const body = await req.json();

    const {
      code,
      description,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscountAmount,
      usageLimit,
      perUserLimit,
      startsAt,
      expiresAt,
      isActive,
    } = body;

    if (!code?.trim() || !discountType || discountValue === undefined) {
      return apiError("code, discountType, and discountValue are required", "BAD_REQUEST", 400);
    }

    const coupon = await AdminService.createCoupon(
      {
        code: code.trim(),
        description,
        discountType: discountType as CouponType,
        discountValue: parseFloat(discountValue),
        minOrderAmount: minOrderAmount ? parseFloat(minOrderAmount) : 0,
        maxDiscountAmount: maxDiscountAmount ? parseFloat(maxDiscountAmount) : null,
        usageLimit: usageLimit ? parseInt(usageLimit, 10) : null,
        perUserLimit: perUserLimit ? parseInt(perUserLimit, 10) : 1,
        startsAt: startsAt ? new Date(startsAt) : new Date(),
        expiresAt: expiresAt ? new Date(expiresAt) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        isActive: isActive ?? true,
      },
      admin.id
    );

    return apiSuccess({ coupon, message: `Coupon "${coupon.code}" created successfully.` }, 201);
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to create coupon", "INTERNAL_SERVER_ERROR", 500);
  }
}
