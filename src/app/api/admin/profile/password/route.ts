import { NextRequest } from "next/server";
import { requireStaff } from "@/lib/auth-utils";
import { changePasswordSchema } from "@/lib/validations/auth";
import { verifyPassword, hashPassword } from "@/lib/password";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const admin = await requireStaff();
    const body = await req.json();

    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      }));
      return apiError("Validation failed", "VALIDATION_ERROR", 422, issues);
    }

    const { currentPassword, newPassword } = parsed.data;

    // Fetch user with hashed password
    const user = await prisma.user.findUnique({
      where: { id: admin.id },
      select: {
        id: true,
        email: true,
        password: true,
      },
    });

    if (!user || !user.password) {
      return apiError("User account not found or has no password set.", "NOT_FOUND", 404);
    }

    // Verify current password
    const isCurrentValid = await verifyPassword(currentPassword, user.password);
    if (!isCurrentValid) {
      return apiError(
        "The current password you entered is incorrect.",
        "INVALID_CURRENT_PASSWORD",
        400
      );
    }

    // Check if new password is same as current password
    const isSameAsCurrent = await verifyPassword(newPassword, user.password);
    if (isSameAsCurrent) {
      return apiError(
        "Your new password cannot be the same as your current password.",
        "BAD_REQUEST",
        400
      );
    }

    // Hash and update password
    const newHashedPassword = await hashPassword(newPassword);

    await prisma.user.update({
      where: { id: admin.id },
      data: { password: newHashedPassword },
    });

    // Create Audit Log
    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: "ADMIN_PASSWORD_CHANGE",
        entityType: "User",
        entityId: admin.id,
        newState: {
          passwordChangedAt: new Date().toISOString(),
        },
      },
    });

    return apiSuccess({
      message: "Your password has been changed successfully. Please remember your new password for your next sign-in.",
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to change password", "INTERNAL_SERVER_ERROR", 500);
  }
}
