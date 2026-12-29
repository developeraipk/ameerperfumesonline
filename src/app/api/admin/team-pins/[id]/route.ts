import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/auth-utils";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import { getClientIpFromHeaders } from "@/lib/super-admin-security";
import {
  assertUniquePin,
  deleteTeamMember,
  TPIN_REGEX,
  updateTeamMember,
  verifyAndConsumeTeamPinApprovalOtp,
} from "@/lib/team-pins";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireSuperAdmin();
    const { id } = await context.params;
    const body = await req.json();

    const rawNewPin =
      typeof body?.newPin === "string" ? body.newPin.trim() : undefined;
    let otpApproved = false;

    if (rawNewPin !== undefined && rawNewPin !== "") {
      // Validate format & uniqueness BEFORE consuming single-use OTP
      if (!TPIN_REGEX.test(rawNewPin)) {
        throw new AppError("T-PIN must be 4 to 6 numeric digits.", "BAD_REQUEST", 400);
      }
      await assertUniquePin(rawNewPin, id);

      await verifyAndConsumeTeamPinApprovalOtp({
        userId: admin.id,
        purpose: "reset",
        targetMemberId: id,
        code: body?.otpCode,
      });
      otpApproved = true;
    }

    const member = await updateTeamMember({
      memberId: id,
      name: typeof body?.name === "string" ? body.name : undefined,
      roleTitle: typeof body?.roleTitle === "string" ? body.roleTitle : undefined,
      phone:
        body?.phone !== undefined
          ? typeof body.phone === "string"
            ? body.phone
            : null
          : undefined,
      isActive: typeof body?.isActive === "boolean" ? body.isActive : undefined,
      newPin: rawNewPin && rawNewPin !== "" ? rawNewPin : undefined,
      actorUserId: admin.id,
      otpApproved,
      ipAddress: getClientIpFromHeaders(req.headers),
      userAgent: req.headers.get("user-agent") || undefined,
    });

    return apiSuccess({
      member,
      message: otpApproved
        ? `T-PIN reset for ${member.name} with developer OTP approval.`
        : `${member.name} updated.`,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("[TEAM_PINS_PATCH] Error:", error);
    return apiError("Failed to update team member.", "INTERNAL_SERVER_ERROR", 500);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireSuperAdmin();
    const { id } = await context.params;

    const removed = await deleteTeamMember({
      memberId: id,
      actorUserId: admin.id,
    });

    return apiSuccess({
      removed,
      message: `${removed.name} removed. Past order action history is preserved.`,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("[TEAM_PINS_DELETE] Error:", error);
    return apiError("Failed to remove team member.", "INTERNAL_SERVER_ERROR", 500);
  }
}
