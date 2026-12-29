import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/auth-utils";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import {
  createTeamMember,
  getTeamMembersWithStatsAndLogs,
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

    const member = await createTeamMember({
      name: typeof body?.name === "string" ? body.name : "",
      roleTitle: typeof body?.roleTitle === "string" ? body.roleTitle : "Super Admin Team",
      phone: typeof body?.phone === "string" ? body.phone : null,
      pin: typeof body?.pin === "string" ? body.pin : "",
      actorUserId: admin.id,
    });

    return apiSuccess(
      { member, message: `${member.name} added with personal T-PIN.` },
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
