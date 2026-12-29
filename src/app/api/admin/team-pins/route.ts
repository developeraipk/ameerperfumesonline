import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/auth-utils";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import { getClientIpFromHeaders } from "@/lib/super-admin-security";
import {
  assertUniquePin,
  createTeamMember,
  getTeamMembersWithStatsAndLogs,
  TPIN_REGEX,
  verifyAndConsumeTeamPinApprovalOtp,
} from "@/lib/team-pins";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await requireSuperAdmin();
    const { searchParams } = new URL(req.url);
    const memberId = searchParams.get("memberId") || undefined;
    const data = await getTeamMembersWithStatsAndLogs({ memberId });
    return apiSuccess(data);
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("[TEAM_PINS_GET] Error:", error);
    return apiError("Failed to load team members and logs.", "INTERNAL_SERVER_ERROR", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireSuperAdmin();
    const body = await req.json();

    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const roleTitle =
      typeof body?.roleTitle === "string" ? body.roleTitle : "Super Admin Team";
    const phone = typeof body?.phone === "string" ? body.phone : null;
    const pin = typeof body?.pin === "string" ? body.pin.trim() : "";
    const otpCode = body?.otpCode;

    // Validate inputs & uniqueness BEFORE consuming the single-use OTP
    if (name.length < 2) {
      throw new AppError("Team member name must be at least 2 characters.", "BAD_REQUEST", 400);
    }
    if (!TPIN_REGEX.test(pin)) {
      throw new AppError("T-PIN must be 4 to 6 numeric digits (e.g. 4829).", "BAD_REQUEST", 400);
    }
    await assertUniquePin(pin);

    await verifyAndConsumeTeamPinApprovalOtp({
      userId: admin.id,
      purpose: "create",
      code: otpCode,
    });

    const member = await createTeamMember({
      name,
      roleTitle,
      phone,
      pin,
      actorUserId: admin.id,
      otpApproved: true,
      ipAddress: getClientIpFromHeaders(req.headers),
      userAgent: req.headers.get("user-agent") || undefined,
    });

    return apiSuccess(
      { member, message: `${member.name} added with developer OTP approval & personal T-PIN.` },
      201
    );
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("[TEAM_PINS_POST] Error:", error);
    return apiError("Failed to add team member.", "INTERNAL_SERVER_ERROR", 500);
  }
}
