import { NextRequest } from "next/server";
import { z } from "zod";
import { OtpService } from "@/services/otp-service";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import { rateLimit } from "@/lib/rate-limit";

const verifyOtpSchema = z.object({
  email: z.string().email("Please provide a valid email address."),
  code: z
    .string()
    .min(6, "Verification code must be 6 digits.")
    .max(6, "Verification code must be 6 digits.")
    .regex(/^[0-9]{6}$/, "Verification code must contain only numbers."),
});

export async function POST(req: NextRequest) {
  try {
    // 1. Rate limiting: max 15 verification attempts per minute per IP
    const clientIp = req.headers.get("x-forwarded-for") || "local";
    const rl = rateLimit(`verify-otp:${clientIp}`, 15, 60 * 1000);
    if (!rl.success) {
      return apiError(
        "Too many verification attempts. Please wait a minute.",
        "RATE_LIMIT_EXCEEDED",
        429
      );
    }

    // 2. Validate request body
    const body = await req.json();
    const parsed = verifyOtpSchema.safeParse(body);

    if (!parsed.success) {
      const issue = parsed.error.issues[0]?.message || "Invalid verification code input.";
      return apiError(issue, "VALIDATION_ERROR", 422);
    }

    // 3. Verify OTP via service
    const result = await OtpService.verifyOtp(parsed.data.email, parsed.data.code);

    return apiSuccess({
      verified: true,
      email: parsed.data.email,
      message: result.message || "Account verified successfully! You can now sign in.",
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }

    console.error("OTP verification error:", error);
    return apiError(
      "An unexpected error occurred while verifying the code.",
      "INTERNAL_SERVER_ERROR",
      500
    );
  }
}
