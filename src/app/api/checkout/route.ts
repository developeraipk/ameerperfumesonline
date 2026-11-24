import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { OrderService } from "@/services/order-service";
import { checkoutSubmitSchema } from "@/lib/validations/checkout";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import { hashPassword } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    // 1. Rate Limiting to prevent denial-of-inventory & automated spam orders
    const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rl = rateLimit(`checkout:${clientIp}`, 10, 15 * 60 * 1000);
    if (!rl.success) {
      return apiError(
        "Too many order attempts in a short timeframe. Please wait a few minutes before trying again.",
        "RATE_LIMIT_EXCEEDED",
        429
      );
    }

    const session = await auth();
    const body = await req.json();

    const parsed = checkoutSubmitSchema.safeParse(body);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      }));
      return apiError("Invalid checkout details", "VALIDATION_ERROR", 422, issues);
    }

    let customerId = session?.user?.id;

    // Guest checkout fallback: resolve or create customer account safely
    if (!customerId) {
      const rawEmail = parsed.data.shippingAddress.email.toLowerCase().trim();
      const guestEmail = rawEmail.includes("@")
        ? rawEmail
        : `${rawEmail.replace(/[^0-9]/g, "")}@customer.ameerperfumes.pk`;

      // Security: Only match existing accounts with role="CUSTOMER". Never attach guest orders to admin/staff accounts.
      let existingUser = await prisma.user.findFirst({
        where: {
          role: "CUSTOMER",
          OR: [
            { email: guestEmail },
            { phone: parsed.data.shippingAddress.phone },
          ],
        },
      });

      if (!existingUser) {
        // Ensure email uniqueness if an admin/staff account exists with this email
        const emailCollision = await prisma.user.findUnique({
          where: { email: guestEmail },
          select: { id: true, role: true },
        });

        const finalEmail = emailCollision
          ? `guest_${Date.now()}_${crypto.randomBytes(3).toString("hex")}@customer.ameerperfumes.pk`
          : guestEmail;

        const randomPass = crypto.randomBytes(16).toString("hex");
        const hashedPassword = await hashPassword(randomPass);

        existingUser = await prisma.user.create({
          data: {
            name: parsed.data.shippingAddress.fullName,
            email: finalEmail,
            phone: parsed.data.shippingAddress.phone,
            password: hashedPassword,
            role: "CUSTOMER",
            isActive: true,
          },
        });
      }

      customerId = existingUser.id;
    }

    const order = await OrderService.createOrder(parsed.data, customerId);

    return apiSuccess(
      {
        order,
        message: "Your royal order has been placed successfully.",
      },
      201
    );
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    console.error("Order creation error:", error);
    return apiError("Unable to complete your order. Please try again.", "INTERNAL_SERVER_ERROR", 500);
  }
}
