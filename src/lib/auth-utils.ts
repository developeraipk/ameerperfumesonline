import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { UnauthorizedError, ForbiddenError } from "@/lib/exceptions";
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

  return {
    ...user,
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

  return dbUser;
}
