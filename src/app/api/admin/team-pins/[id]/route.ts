import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/auth-utils";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import { deleteTeamMember, updateTeamMember } from "@/lib/team-pins";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireSuperAdmin();
    const { id } = await context.params;
    const body = await req.json();

    const member = await updateTeamMember({
      memberId: id,
      name: typeof body?.name === "string" ? body.name : undefined,
      roleTitle: typeof body?.roleTitle === "string" ? body.roleTitle : undefined,
      phone: body?.phone !== undefined ? (typeof body.phone === "string" ? body.phone : null) : undefined,
      isActive: typeof body?.isActive === "boolean" ? body.isActive : undefined,
      newPin: typeof body?.newPin === "string" ? body.newPin : undefined,
      actorUserId: admin.id,
    });

    return apiSuccess({
      member,
      message: body?.newPin
        ? `T-PIN reset for ${member.name}.`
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
