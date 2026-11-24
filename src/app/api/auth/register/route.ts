import { NextRequest } from "next/server";
import { registerSchema } from "@/lib/validations/auth";
import { UserService } from "@/services/user-service";
import { OtpService } from "@/services/otp-service";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    // 1. Rate Limiting per IP
    const clientIp = req.headers.get("x-forwarded-for") || "local";
    const rl = rateLimit(`register:${clientIp}`, 10, 60 * 1000);
    if (!rl.success) {
      return apiError("Too many registration requests. Please wait a minute.", "RATE_LIMIT_EXCEEDED", 429);
    }

    // 2. Body parsing & Zod Validation
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
      return apiError("Validation failed", "VALIDATION_ERROR", 422, issues);
    }

    // 3. User Registration via Service
    const user = await UserService.registerCustomer(parsed.data);

    // 4. Generate & Send 6-digit OTP from noreply@ameerperfumespk.com
    const otpResult = await OtpService.generateAndSendOtp(user.email, user.name);

    return apiSuccess(
      {
        user,
        requiresOtp: true,
        email: user.email,
        message: otpResult.message,
        devOtp: otpResult.devOtp,
      },
      201
    );
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }

    console.error("Registration error:", error);
    return apiError("An unexpected error occurred during registration.", "INTERNAL_SERVER_ERROR", 500);
  }
}
