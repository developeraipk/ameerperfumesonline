import { NextRequest } from "next/server";
import { requireSuperAdminIdentityOnly } from "@/lib/auth-utils";
import { rateLimit } from "@/lib/rate-limit";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import {
  getClientIpFromHeaders,
  parseDeviceLabel,
  sendSuperAdminAccessOtp,
  verifySuperAdminDeviceCookie,
} from "@/lib/super-admin-security";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const admin = await requireSuperAdminIdentityOnly();

    // If this browser is already verified for this SUPER_ADMIN, skip sending another email
    const existingDevice = await verifySuperAdminDeviceCookie(admin.id);
    if (existingDevice) {
      return apiSuccess({
        alreadyVerified: true,
        redirectTo: "/admin",
        message: "This device is already verified.",
      });
    }

    const ipAddress = getClientIpFromHeaders(req.headers);
    const userAgent = req.headers.get("user-agent") || "";
    const deviceLabel = parseDeviceLabel(userAgent);

    // Extra in-memory burst guard (max 5 sends per 15 minutes per admin account)
    const rl = rateLimit(`sa-otp-send:${admin.id}`, 5, 15 * 60 * 1000);
    if (!rl.success) {
      const waitMinutes = Math.max(1, Math.ceil(rl.resetMs / 60000));
      return apiError(
        `Too many verification code requests. Please wait ${waitMinutes} minute${waitMinutes === 1 ? "" : "s"}.`,
        "RATE_LIMITED",
        429,
        { retryAfterSeconds: Math.ceil(rl.resetMs / 1000) }
      );
    }

    const result = await sendSuperAdminAccessOtp({
      userId: admin.id,
      userName: admin.name,
      userEmail: admin.email,
      deviceLabel,
      userAgent,
      ipAddress,
    });

    return apiSuccess({
      alreadyVerified: false,
      ...result,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode, error.details);
    }
    console.error("[SUPER_ADMIN_OTP_SEND] Unexpected error:", error);
    return apiError(
      "Failed to send Super Admin verification code.",
      "INTERNAL_SERVER_ERROR",
      500
    );
  }
}
