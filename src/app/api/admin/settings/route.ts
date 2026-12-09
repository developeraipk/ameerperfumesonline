import { NextRequest } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";

function invalidateStorefrontCaches(key: string) {
  revalidateTag("store-settings", { expire: 0 });
  if (key === "hero_slides") {
    revalidateTag("hero-slides", { expire: 0 });
  } else if (key === "gender_collections") {
    revalidateTag("gender-collections", { expire: 0 });
  } else if (
    key.startsWith("announcement_bar") ||
    key.startsWith("free_delivery_nationwide")
  ) {
    revalidateTag("announcement-bar", { expire: 0 });
  } else if (key.startsWith("promo_popup")) {
    revalidateTag("promo-popup", { expire: 0 });
  }
  revalidatePath("/");
  revalidatePath("/api/settings/public");
}

export async function GET() {
  try {
    await requireAdmin();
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
    const admin = await requireAdmin();
    const body = await req.json();

    const { key, value } = body;
    if (!key || value === undefined) {
      return apiError("key and value are required.", "BAD_REQUEST", 400);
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
