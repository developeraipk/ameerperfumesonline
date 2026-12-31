import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/auth-utils";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import {
  getClientIpFromHeaders,
  parseDeviceLabel,
} from "@/lib/super-admin-security";
import { sendBankSettingsApprovalOtp } from "@/lib/settings-security";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const admin = await requireSuperAdmin();
    const body = await req.json();

    const rawChanges = Array.isArray(body?.changes) ? body.changes : [];
    const changes = rawChanges
      .filter(
        (item: unknown): item is { key: string; value: unknown } =>
          Boolean(item) &&
          typeof item === "object" &&
          typeof (item as { key?: unknown }).key === "string" &&
          (item as { value?: unknown }).value !== undefined
      )
      .map((item: { key: string; value: unknown }) => ({
        key: item.key.trim(),
        newValue: String(item.value),
      }));

    const ipAddress = getClientIpFromHeaders(req.headers);
    const userAgent = req.headers.get("user-agent") || "";
    const deviceLabel = parseDeviceLabel(userAgent);

    const result = await sendBankSettingsApprovalOtp({
      userId: admin.id,
      userName: admin.name,
      userEmail: admin.email,
      changes,
      deviceLabel,
      ipAddress,
      userAgent,
    });

    return apiSuccess(result);
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("[BANK_SETTINGS_OTP_SEND] Error:", error);
    return apiError(
      "Failed to send bank settings approval OTP email.",
      "INTERNAL_SERVER_ERROR",
      500
    );
  }
}
