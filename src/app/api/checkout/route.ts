import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { OrderService } from "@/services/order-service";
import { checkoutSubmitSchema } from "@/lib/validations/checkout";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import { hashPassword } from "@/lib/password";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  try {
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

    // Guest checkout fallback: resolve or create patron
    if (!customerId) {
      const guestEmail = parsed.data.shippingAddress.email.toLowerCase().trim();
      let existingUser = await prisma.user.findUnique({
        where: { email: guestEmail },
      });

      if (!existingUser) {
        // Create new guest customer account
        const randomPass = crypto.randomBytes(16).toString("hex");
        const hashedPassword = await hashPassword(randomPass);

        existingUser = await prisma.user.create({
          data: {
            name: parsed.data.shippingAddress.fullName,
            email: guestEmail,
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
