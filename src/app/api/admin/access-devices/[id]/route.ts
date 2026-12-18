import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/auth-utils";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import { isProductionEmailRuntime } from "@/lib/email";
import {
  SUPER_ADMIN_DEVICE_COOKIE,
  getClientIpFromHeaders,
  getCurrentDeviceTokenHash,
  revokeTrustedDevice,
} from "@/lib/super-admin-security";

export const dynamic = "force-dynamic";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireSuperAdmin();
    const { id } = await context.params;

    if (!id || id.length > 100) {
      return apiError("Invalid device ID.", "BAD_REQUEST", 400);
    }

    const currentTokenHash = await getCurrentDeviceTokenHash();
    const { removed, wasCurrentDevice } = await revokeTrustedDevice(id, admin.id, {
      ipAddress: getClientIpFromHeaders(req.headers),
      userAgent: req.headers.get("user-agent") || undefined,
      currentTokenHash,
    });

    const response = apiSuccess({
      removed,
      wasCurrentDevice,
      message: wasCurrentDevice
        ? "This device's access has been removed. A fresh verification code will be required."
        : `Access removed for ${removed.userName || removed.userEmail} (${removed.deviceLabel}).`,
    });

    if (wasCurrentDevice) {
      response.cookies.set(SUPER_ADMIN_DEVICE_COOKIE, "", {
        httpOnly: true,
        sameSite: "lax",
        secure: isProductionEmailRuntime(),
        path: "/",
        maxAge: 0,
      });
    }

    return response;
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("[ADMIN_ACCESS_DEVICES_DELETE] Unexpected error:", error);
    return apiError(
      "Failed to remove trusted device access.",
      "INTERNAL_SERVER_ERROR",
      500
    );
  }
}
