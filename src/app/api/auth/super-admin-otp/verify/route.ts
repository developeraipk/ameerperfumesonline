import { NextRequest } from "next/server";
import { requireSuperAdminIdentityOnly } from "@/lib/auth-utils";
import { rateLimit } from "@/lib/rate-limit";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import {
  getClientIpFromHeaders,
  getDeviceCookieOptions,
  parseDeviceLabel,
  verifySuperAdminAccessOtp,
} from "@/lib/super-admin-security";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const admin = await requireSuperAdminIdentityOnly();

    const rl = rateLimit(`sa-otp-verify:${admin.id}`, 12, 10 * 60 * 1000);
    if (!rl.success) {
      return apiError(
        "Too many verification attempts. Please wait a few minutes and try again.",
        "RATE_LIMITED",
        429
      );
    }

    let body: { code?: unknown };
    try {
      body = await req.json();
    } catch {
      return apiError("Invalid JSON request body.", "BAD_REQUEST", 400);
    }

    const code = typeof body.code === "string" ? body.code : "";
    const ipAddress = getClientIpFromHeaders(req.headers);
    const userAgent = req.headers.get("user-agent") || "";
    const deviceLabel = parseDeviceLabel(userAgent);

    const { rawToken, device } = await verifySuperAdminAccessOtp({
      userId: admin.id,
      userName: admin.name,
      userEmail: admin.email,
      role: admin.role,
      code,
      deviceLabel,
      userAgent,
      ipAddress,
    });

    const cookieOptions = getDeviceCookieOptions();
    const response = apiSuccess({
      verified: true,
      redirectTo: "/admin",
      device,
      message: "Device verified. Redirecting to the Super Admin portal.",
    });

    response.cookies.set(cookieOptions.name, rawToken, {
      httpOnly: cookieOptions.httpOnly,
      sameSite: cookieOptions.sameSite,
      secure: cookieOptions.secure,
      path: cookieOptions.path,
      maxAge: cookieOptions.maxAge,
    });

    return response;
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode, error.details);
    }
    console.error("[SUPER_ADMIN_OTP_VERIFY] Unexpected error:", error);
    return apiError(
      "Failed to verify Super Admin access code.",
      "INTERNAL_SERVER_ERROR",
      500
    );
  }
}
