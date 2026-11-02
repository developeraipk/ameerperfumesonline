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
 * Convenience helper to require ADMIN role strictly.
 */
export async function requireAdmin(): Promise<AuthenticatedUser> {
  return requireRole(["ADMIN"], true);
}

/**
 * Convenience helper to require Management staff (MANAGER or ADMIN).
 */
export async function requireManagerOrAdmin(): Promise<AuthenticatedUser> {
  return requireRole(["MANAGER", "ADMIN"], true);
}

/**
 * Convenience helper to require any Staff member (STAFF, MANAGER, ADMIN).
 */
export async function requireStaff(): Promise<AuthenticatedUser> {
  return requireRole(["STAFF", "MANAGER", "ADMIN"], true);
}
