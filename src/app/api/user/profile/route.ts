import { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth-utils";
import { UserService } from "@/services/user-service";
import { updateProfileSchema } from "@/lib/validations/auth";
import { apiSuccess, apiError, apiUnauthorized } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const sessionUser = await requireAuth();
    const user = await UserService.getSafeUserById(sessionUser.id);

    if (!user) {
      return apiUnauthorized("User not found or session invalid.");
    }

    return apiSuccess({ user });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to fetch user profile", "INTERNAL_SERVER_ERROR", 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const sessionUser = await requireAuth();
    const body = await req.json();
    const parsed = updateProfileSchema.safeParse(body);

    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
      return apiError("Validation failed", "VALIDATION_ERROR", 422, issues);
    }

    const updatedUser = await prisma.user.update({
      where: { id: sessionUser.id },
      data: {
        ...(parsed.data.name ? { name: parsed.data.name } : {}),
        ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone || null } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        isActive: true,
        createdAt: true,
      },
    });

    return apiSuccess({ user: updatedUser, message: "Profile updated successfully." });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to update profile", "INTERNAL_SERVER_ERROR", 500);
  }
}
