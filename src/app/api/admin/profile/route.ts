import { NextRequest } from "next/server";
import { requireStaff } from "@/lib/auth-utils";
import { adminUpdateProfileSchema } from "@/lib/validations/auth";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const admin = await requireStaff();

    const user = await prisma.user.findUnique({
      where: { id: admin.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!user) {
      return apiError("Admin profile not found", "NOT_FOUND", 404);
    }

    return apiSuccess({ user });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to fetch admin profile", "INTERNAL_SERVER_ERROR", 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireStaff();
    const body = await req.json();

    const parsed = adminUpdateProfileSchema.safeParse(body);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      }));
      return apiError("Validation failed", "VALIDATION_ERROR", 422, issues);
    }

    const { name, email, phone } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    // Check if email is already taken by another account
    if (normalizedEmail !== admin.email.toLowerCase()) {
      const conflict = await prisma.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true },
      });

      if (conflict && conflict.id !== admin.id) {
        return apiError(
          "An account with this email address already exists. Please choose a different email.",
          "CONFLICT",
          409
        );
      }
    }

    const previousUser = await prisma.user.findUnique({
      where: { id: admin.id },
      select: { name: true, email: true, phone: true },
    });

    const updatedUser = await prisma.user.update({
      where: { id: admin.id },
      data: {
        name,
        email: normalizedEmail,
        phone: phone || null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    // Create Audit Log
    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: "ADMIN_PROFILE_UPDATE",
        entityType: "User",
        entityId: admin.id,
        previousState: previousUser || undefined,
        newState: {
          name: updatedUser.name,
          email: updatedUser.email,
          phone: updatedUser.phone,
        },
      },
    });

    return apiSuccess({
      user: updatedUser,
      message: "Your profile details have been updated successfully.",
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to update profile", "INTERNAL_SERVER_ERROR", 500);
  }
}
