import { NextRequest } from "next/server";
import { z } from "zod";
import { OtpService } from "@/services/otp-service";
import { prisma } from "@/lib/prisma";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import { rateLimit } from "@/lib/rate-limit";

const resendOtpSchema = z.object({
  email: z.string().email("Please provide a valid email address."),
});

export async function POST(req: NextRequest) {
  try {
    // 1. Rate limiting: max 5 resend requests per minute per IP
    const clientIp = req.headers.get("x-forwarded-for") || "local";
    const rl = rateLimit(`resend-otp:${clientIp}`, 5, 60 * 1000);
    if (!rl.success) {
      return apiError(
        "Too many code requests. Please wait a minute.",
        "RATE_LIMIT_EXCEEDED",
        429
      );
    }

    // 2. Validate request body
    const body = await req.json();
    const parsed = resendOtpSchema.safeParse(body);

    if (!parsed.success) {
      const issue = parsed.error.issues[0]?.message || "Invalid email address.";
      return apiError(issue, "VALIDATION_ERROR", 422);
    }

    // 3. Verify user exists
    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
      select: { name: true, emailVerified: true },
    });

    if (user?.emailVerified) {
      return apiError(
        "This account is already verified. You can sign in directly.",
        "ALREADY_VERIFIED",
        400
      );
    }

    // 4. Generate & Send new 6-digit OTP
    const result = await OtpService.generateAndSendOtp(
      parsed.data.email,
      user?.name || null
    );

    return apiSuccess({
      sent: true,
      email: parsed.data.email,
      message: result.message,
      devOtp: result.devOtp,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }

    console.error("Resend OTP error:", error);
    return apiError(
      "An unexpected error occurred while sending the verification code.",
      "INTERNAL_SERVER_ERROR",
      500
    );
  }
}
