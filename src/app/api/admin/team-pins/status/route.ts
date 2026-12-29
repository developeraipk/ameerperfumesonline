import { requireSuperAdmin } from "@/lib/auth-utils";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import { getTeamPinStatus } from "@/lib/team-pins";

export const dynamic = "force-dynamic";

/**
 * Lightweight endpoint for the Super Admin T-PIN modal — never returns PIN hashes.
 */
export async function GET() {
  try {
    await requireSuperAdmin();
    const status = await getTeamPinStatus();
    return apiSuccess(status);
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to check T-PIN status.", "INTERNAL_SERVER_ERROR", 500);
  }
}
