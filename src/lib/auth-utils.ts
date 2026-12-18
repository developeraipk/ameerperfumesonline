import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { UnauthorizedError, ForbiddenError } from "@/lib/exceptions";
import { verifySuperAdminDeviceCookie } from "@/lib/super-admin-security";
import { Role } from "@prisma/client";

export interface AuthenticatedUser {
  id: string;
  name?: string | null;
  email: string;
  role: Role;
  phone?: string | null;
}

/**
 * Ensures a request is authenticated.
 * Returns the current session user.
 */
export async function requireAuth(): Promise<AuthenticatedUser> {
  const session = await auth();

  if (!session?.user?.id || !session.user.email) {
    throw new UnauthorizedError("You must be logged in to perform this action.");
  }

  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role: session.user.role,
    phone: session.user.phone,
  };
}

/**
 * Ensures the authenticated user possesses one of the authorized roles.
 * Re-verifies role against the database for sensitive operations to prevent stale JWT privilege escalation.
 */
export async function requireRole(
  allowedRoles: Role[],
  reverifyDatabase = true
): Promise<AuthenticatedUser> {
  const user = await requireAuth();

  if (!reverifyDatabase) {
    if (!allowedRoles.includes(user.role)) {
      throw new ForbiddenError("You do not have permission to access this resource.");
    }
    return user;
  }

  // Database verification
  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { role: true, isActive: true },
  });

  if (!dbUser || !dbUser.isActive) {
    throw new UnauthorizedError("User account is inactive or not found.");
  }

  if (!allowedRoles.includes(dbUser.role)) {
    throw new ForbiddenError("You do not have permission to access this resource.");
  }

  // Require trusted-device OTP verification for SUPER_ADMIN on all non-customer/admin APIs
  if (dbUser.role === "SUPER_ADMIN" && !allowedRoles.includes("CUSTOMER")) {
    const trustedDevice = await verifySuperAdminDeviceCookie(user.id);
    if (!trustedDevice) {
      throw new ForbiddenError(
        "Super Admin device verification required. Please verify this device at /admin-verify."
      );
    }
  }

  return {
    ...user,
    role: dbUser.role,
  };
}

/**
 * Verifies the authenticated user is an active SUPER_ADMIN in the database
 * WITHOUT requiring the trusted-device cookie.
 * Strictly for the Super Admin OTP send/verify endpoints.
 */
export async function requireSuperAdminIdentityOnly(): Promise<AuthenticatedUser> {
  const user = await requireAuth();

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { name: true, email: true, role: true, isActive: true },
  });

  if (!dbUser || !dbUser.isActive) {
    throw new UnauthorizedError("User account is inactive or not found.");
  }

  if (dbUser.role !== "SUPER_ADMIN") {
    throw new ForbiddenError("Super Admin privileges are required.");
  }

  return {
    ...user,
    name: dbUser.name,
    email: dbUser.email,
    role: dbUser.role,
  };
}

/**
 * Convenience helper to require SUPER_ADMIN role strictly.
 */
export async function requireSuperAdmin(): Promise<AuthenticatedUser> {
  return requireRole(["SUPER_ADMIN"], true);
}

/**
 * Convenience helper to require Full Admin role (SUPER_ADMIN or ADMIN).
 */
export async function requireAdmin(): Promise<AuthenticatedUser> {
  return requireRole(["SUPER_ADMIN", "ADMIN"], true);
}

/**
 * Convenience helper to require Management staff (MANAGER, ADMIN, or SUPER_ADMIN).
 */
export async function requireManagerOrAdmin(): Promise<AuthenticatedUser> {
  return requireRole(["SUPER_ADMIN", "ADMIN", "MANAGER"], true);
}

/**
 * Convenience helper to require any Staff member (ORDER_ADMIN, STAFF, MANAGER, ADMIN, SUPER_ADMIN).
 */
export async function requireStaff(): Promise<AuthenticatedUser> {
  return requireRole(["STAFF", "ORDER_ADMIN", "MANAGER", "ADMIN", "SUPER_ADMIN"], true);
}

/**
 * Convenience helper to require Order Administration staff (ORDER_ADMIN, MANAGER, ADMIN, SUPER_ADMIN).
 * Excludes read-only STAFF role from mutating orders, stock, or payment statuses.
 */
export async function requireOrderAdminOrAbove(): Promise<AuthenticatedUser> {
  return requireRole(["ORDER_ADMIN", "MANAGER", "ADMIN", "SUPER_ADMIN"], true);
}

/**
 * Server Component page guard that redirects unauthorized users (e.g. Master Admin attempting to access products/coupons/settings).
 */
export async function assertAdminPageAccess(
  allowedRoles: Role[] = ["SUPER_ADMIN"],
  redirectTo = "/admin"
) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/admin");
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });

  if (!dbUser || !dbUser.isActive || !allowedRoles.includes(dbUser.role)) {
    redirect(redirectTo);
  }

  if (dbUser.role === "SUPER_ADMIN") {
    const trustedDevice = await verifySuperAdminDeviceCookie(dbUser.id);
    if (!trustedDevice) {
      redirect("/admin-verify");
    }
  }

  return dbUser;
}
