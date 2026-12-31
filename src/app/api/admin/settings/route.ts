import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { invalidateStorefrontCaches } from "@/lib/cache-invalidation";
import { isProtectedSettingKey } from "@/lib/super-admin-security";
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

    // Batch update support: { updates: [{ key, value }, ...] }
    if (Array.isArray(body?.updates)) {
      const updates = body.updates as { key?: unknown; value?: unknown }[];
      if (updates.length === 0) {
        return apiError("No settings provided to update.", "BAD_REQUEST", 400);
      }

      const validUpdates: { key: string; value: string }[] = [];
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

      const updatedSettings = [];
      for (const item of validUpdates) {
        const updated = await AdminService.updateStoreSetting(item.key, item.value, admin.id);
        invalidateStorefrontCaches(item.key);
        updatedSettings.push(updated);
      }

      return apiSuccess({
        settings: updatedSettings,
        count: updatedSettings.length,
        message: `${updatedSettings.length} setting${updatedSettings.length === 1 ? "" : "s"} saved successfully.`,
      });
    }

    const { key, value } = body;
    if (!key || value === undefined) {
      return apiError("key and value are required.", "BAD_REQUEST", 400);
    }

    if (typeof key !== "string" || isProtectedSettingKey(key)) {
      return apiError("This security setting cannot be modified here.", "FORBIDDEN", 403);
    }

    const cleanKey = key.trim();
    const updated = await AdminService.updateStoreSetting(cleanKey, String(value), admin.id);
    invalidateStorefrontCaches(cleanKey);

    return apiSuccess({
      setting: updated,
      message: `Setting "${cleanKey}" updated successfully.`,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("[ADMIN_SETTINGS_PATCH] Error:", error);
    return apiError("Failed to update setting", "INTERNAL_SERVER_ERROR", 500);
  }
}
