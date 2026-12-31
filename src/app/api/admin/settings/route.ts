import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { invalidateStorefrontCaches } from "@/lib/cache-invalidation";
import {
  getClientIpFromHeaders,
  isProtectedSettingKey,
} from "@/lib/super-admin-security";
import {
  isDeliveryPricingSettingKey,
  isPaymentAccountSettingKey,
  verifyAndConsumeBankSettingsApprovalOtp,
} from "@/lib/settings-security";
import {
  verifySuperAdminActionPin,
  type TeamPinActor,
} from "@/lib/team-pins";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";

export async function GET() {
  try {
    await requireSuperAdmin();
    const data = await AdminService.getStoreSettings();
    return apiSuccess(data);
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to fetch settings", "INTERNAL_SERVER_ERROR", 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireSuperAdmin();
    const body = await req.json();

    const ipAddress = getClientIpFromHeaders(req.headers);
    const userAgent = req.headers.get("user-agent") || undefined;

    // Normalize both batch { updates: [...] } and single { key, value } payloads
    let validUpdates: { key: string; value: string }[] = [];
    const isBatch = Array.isArray(body?.updates);

    if (isBatch) {
      const updates = body.updates as { key?: unknown; value?: unknown }[];
      if (updates.length === 0) {
        return apiError("No settings provided to update.", "BAD_REQUEST", 400);
      }
      for (const item of updates) {
        if (typeof item?.key !== "string" || !item.key.trim() || item.value === undefined) {
          return apiError("Each update must include a valid key and value.", "BAD_REQUEST", 400);
        }
        const cleanKey = item.key.trim();
        if (isProtectedSettingKey(cleanKey)) {
          return apiError("This security setting cannot be modified here.", "FORBIDDEN", 403);
        }
        validUpdates.push({ key: cleanKey, value: String(item.value) });
      }
    } else {
      const { key, value } = body;
      if (!key || value === undefined) {
        return apiError("key and value are required.", "BAD_REQUEST", 400);
      }
      if (typeof key !== "string" || isProtectedSettingKey(key)) {
        return apiError("This security setting cannot be modified here.", "FORBIDDEN", 403);
      }
      validUpdates = [{ key: key.trim(), value: String(value) }];
    }

    // Security Gate 1: Bank / JazzCash / Easypaisa changes require Developer Email OTP
    const touchesPaymentAccount = validUpdates.some((u) =>
      isPaymentAccountSettingKey(u.key)
    );
    let otpApproved = false;
    if (touchesPaymentAccount) {
      await verifyAndConsumeBankSettingsApprovalOtp({
        userId: admin.id,
        code: body?.otpCode,
      });
      otpApproved = true;
    }

    // Security Gate 2: Delivery pricing / free-delivery campaign changes require Team T-PIN
    const touchesDeliveryPricing = validUpdates.some((u) =>
      isDeliveryPricingSettingKey(u.key)
    );
    let teamActor: TeamPinActor | undefined;
    if (touchesDeliveryPricing) {
      teamActor = await verifySuperAdminActionPin({
        pin: body?.teamPin,
        memberId: body?.teamMemberId,
        sessionUser: admin,
        clientIp: ipAddress,
      });
    }

    const updatedSettings = [];
    for (const item of validUpdates) {
      const updated = await AdminService.updateStoreSetting(
        item.key,
        item.value,
        admin.id,
        {
          otpApproved: otpApproved && isPaymentAccountSettingKey(item.key),
          teamActor: isDeliveryPricingSettingKey(item.key) ? teamActor : undefined,
          ipAddress,
          userAgent,
        }
      );
      invalidateStorefrontCaches(item.key);
      updatedSettings.push(updated);
    }

    if (isBatch) {
      return apiSuccess({
        settings: updatedSettings,
        count: updatedSettings.length,
        ...(teamActor ? { actor: teamActor } : {}),
        ...(otpApproved ? { otpApproved: true } : {}),
        message: `${updatedSettings.length} setting${updatedSettings.length === 1 ? "" : "s"} saved successfully${
          teamActor ? ` by ${teamActor.name}` : ""
        }.`,
      });
    }

    return apiSuccess({
      setting: updatedSettings[0],
      ...(teamActor ? { actor: teamActor } : {}),
      ...(otpApproved ? { otpApproved: true } : {}),
      message: `Setting "${validUpdates[0].key}" updated successfully${
        teamActor ? ` by ${teamActor.name}` : ""
      }.`,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("[ADMIN_SETTINGS_PATCH] Error:", error);
    return apiError("Failed to update setting", "INTERNAL_SERVER_ERROR", 500);
  }
}
