import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { ConflictError } from "@/lib/exceptions";
import { RegisterInput } from "@/lib/validations/auth";
import { Role } from "@prisma/client";

export interface SafeUser {
  id: string;
  name: string | null;
  email: string;
  role: Role;
  phone: string | null;
  isActive: boolean;
  createdAt: Date;
}

export class UserService {
  /**
   * Registers a new customer with hashed password.
   * Throws ConflictError if email is already taken.
   */
  static async registerCustomer(input: RegisterInput): Promise<SafeUser> {
    const existing = await prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
    });

    if (existing) {
      if (existing.emailVerified) {
        throw new ConflictError("An account with this email address already exists. Please sign in.");
      }
      // Unverified account: update credentials and allow re-verifying with new OTP
      const hashedPassword = await hashPassword(input.password);
      return prisma.user.update({
        where: { id: existing.id },
        data: {
          name: input.name,
          password: hashedPassword,
          phone: input.phone || null,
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
    }

    const hashedPassword = await hashPassword(input.password);

    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email.toLowerCase(),
        password: hashedPassword,
        phone: input.phone || null,
        role: "CUSTOMER",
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

    return user;
  }

  /**
   * Finds a user by email including their password hash (strictly internal for Auth.js authorize callback).
   */
  static async getInternalUserForAuth(email: string) {
    return prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: {
        id: true,
        name: true,
        email: true,
        password: true,
        role: true,
        phone: true,
        isActive: true,
      },
    });
  }

  /**
   * Finds a user by ID, excluding sensitive fields like password.
   */
  static async getSafeUserById(id: string): Promise<SafeUser | null> {
    return prisma.user.findUnique({
      where: { id },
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
  }

  /**
   * Creates or ensures a first admin user exists.
   */
  static async createFirstAdmin(data: {
    name: string;
    email: string;
    password: string;
    phone?: string;
  }): Promise<SafeUser> {
    const existing = await prisma.user.findUnique({
      where: { email: data.email.toLowerCase() },
    });

    if (existing) {
      // Update role to ADMIN if not already
      const updated = await prisma.user.update({
        where: { id: existing.id },
        data: { role: "ADMIN", isActive: true },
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
      return updated;
    }

    const hashedPassword = await hashPassword(data.password);
    return prisma.user.create({
      data: {
        name: data.name,
        email: data.email.toLowerCase(),
        password: hashedPassword,
        phone: data.phone || null,
        role: "ADMIN",
        isActive: true,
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
  }

  /**
   * Creates or promotes a user to SUPER_ADMIN role with full system privileges.
   */
  static async createOrPromoteSuperAdmin(data: {
    name: string;
    email: string;
    password?: string;
    phone?: string;
  }): Promise<SafeUser> {
    const existing = await prisma.user.findUnique({
      where: { email: data.email.toLowerCase() },
    });

    if (existing) {
      const updateData: Record<string, unknown> = {
        role: "SUPER_ADMIN",
        isActive: true,
      };
      if (data.name) updateData.name = data.name;
      if (data.phone) updateData.phone = data.phone;
      if (data.password) updateData.password = await hashPassword(data.password);

      return prisma.user.update({
        where: { id: existing.id },
        data: updateData,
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
    }

    if (!data.password) {
      throw new Error("Password is required to create a new Super Admin.");
    }

    const hashedPassword = await hashPassword(data.password);
    return prisma.user.create({
      data: {
        name: data.name,
        email: data.email.toLowerCase(),
        password: hashedPassword,
        phone: data.phone || null,
        role: "SUPER_ADMIN",
        isActive: true,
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
  }
}
