import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/auth-utils";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import {
  getClientIpFromHeaders,
  parseDeviceLabel,
} from "@/lib/super-admin-security";
import { sendTeamPinApprovalOtp } from "@/lib/team-pins";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const admin = await requireSuperAdmin();
    const body = await req.json();

    const purpose = body?.purpose === "reset" ? "reset" : "create";
    const targetName = typeof body?.targetName === "string" ? body.targetName : "";
    const targetRole = typeof body?.targetRole === "string" ? body.targetRole : null;
    const targetMemberId =
      typeof body?.targetMemberId === "string" ? body.targetMemberId : undefined;

    const ipAddress = getClientIpFromHeaders(req.headers);
    const userAgent = req.headers.get("user-agent") || "";
    const deviceLabel = parseDeviceLabel(userAgent);

    const result = await sendTeamPinApprovalOtp({
      userId: admin.id,
      userName: admin.name,
      userEmail: admin.email,
      purpose,
      targetName,
      targetRole,
      targetMemberId,
      deviceLabel,
      ipAddress,
      userAgent,
    });

    return apiSuccess(result);
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("[TEAM_PIN_OTP_SEND] Error:", error);
    return apiError(
      "Failed to send T-PIN approval OTP email.",
      "INTERNAL_SERVER_ERROR",
      500
    );
  }
}
