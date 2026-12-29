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

    const { key, value } = body;
    if (!key || value === undefined) {
      return apiError("key and value are required.", "BAD_REQUEST", 400);
    }

    if (typeof key !== "string" || isProtectedSettingKey(key)) {
      return apiError("This security setting cannot be modified here.", "FORBIDDEN", 403);
    }

    const updated = await AdminService.updateStoreSetting(key, String(value), admin.id);
    invalidateStorefrontCaches(key);

    return apiSuccess({
      setting: updated,
      message: `Setting "${key}" updated successfully.`,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to update setting", "INTERNAL_SERVER_ERROR", 500);
  }
}
