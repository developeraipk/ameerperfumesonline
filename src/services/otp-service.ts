import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import {
  isProductionEmailRuntime,
  sendVerificationOtpEmail,
} from "@/lib/email";
import { AppError } from "@/lib/exceptions";

export class OtpService {
  /**
   * Generates a 6-digit numeric OTP and sends it via luxury email from noreply@ameerperfumespk.com.
   */
  static async generateAndSendOtp(email: string, name?: string | null) {
    const cleanEmail = email.trim().toLowerCase();

    // 1. Cooldown check: prevent spamming OTP requests (60s minimum interval)
    const recentOtp = await prisma.emailOtp.findFirst({
      where: {
        email: cleanEmail,
        createdAt: {
          gte: new Date(Date.now() - 60 * 1000), // last 60 seconds
        },
      },
      orderBy: { createdAt: "desc" },
    });

    if (recentOtp) {
      const waitSeconds = Math.max(
        1,
        60 - Math.floor((Date.now() - recentOtp.createdAt.getTime()) / 1000)
      );
      throw new AppError(
        `Please wait ${waitSeconds} seconds before requesting another code.`,
        "COOLDOWN_ACTIVE",
        429
      );
    }

    // 2. Generate cryptographically secure 6-digit code (100000 - 999999)
    const otp = crypto.randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // 3. Invalidate previous active unverified OTPs for this email
    await prisma.emailOtp.updateMany({
      where: {
        email: cleanEmail,
        verified: false,
      },
      data: {
        verified: true, // mark as closed
      },
    });

    // 4. Record new OTP in database
    const otpRecord = await prisma.emailOtp.create({
      data: {
        email: cleanEmail,
        code: otp,
        expiresAt,
        verified: false,
        attempts: 0,
      },
    });

    // 5. Send professional email
    const mailResult = await sendVerificationOtpEmail({
      to: cleanEmail,
      name,
      otp,
    });

    if (!mailResult.success) {
      // Remove unsent OTP so user isn't blocked by cooldown when retrying
      await prisma.emailOtp.delete({ where: { id: otpRecord.id } }).catch(() => {});
      throw new AppError(
        mailResult.error ||
          "Could not send the verification email. Please try again later.",
        mailResult.errorCode || "EMAIL_SEND_FAILED",
        502
      );
    }

    const isDevSimulation =
      Boolean(mailResult.simulated) && !isProductionEmailRuntime();

    return {
      success: true,
      message: `A 6-digit verification code has been sent to ${cleanEmail}. Please also check your Spam/Junk folder.`,
      simulated: isDevSimulation,
      // Provide devOtp strictly in non-production simulated mode
      devOtp: isDevSimulation ? otp : undefined,
    };
  }

  /**
   * Validates the 6-digit OTP code submitted by the user.
   */
  static async verifyOtp(email: string, code: string) {
    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = code.trim().replace(/\s+/g, "");

    if (!cleanCode || cleanCode.length !== 6) {
      throw new AppError("Please enter a valid 6-digit code.", "INVALID_CODE_FORMAT", 400);
    }

    // 1. Fetch latest active OTP for this email
    const otpRecord = await prisma.emailOtp.findFirst({
      where: {
        email: cleanEmail,
        verified: false,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!otpRecord) {
      throw new AppError(
        "No active verification code found. Please request a new code.",
        "OTP_NOT_FOUND",
        404
      );
    }

    // 2. Check if expired
    if (new Date() > otpRecord.expiresAt) {
      throw new AppError(
        "This verification code has expired. Please request a new one.",
        "OTP_EXPIRED",
        400
      );
    }

    // 3. Check attempt limit (max 5 attempts)
    if (otpRecord.attempts >= 5) {
      await prisma.emailOtp.update({
        where: { id: otpRecord.id },
        data: { verified: true },
      });
      throw new AppError(
        "Too many failed attempts. This code is invalidated. Please request a new one.",
        "TOO_MANY_ATTEMPTS",
        429
      );
    }

    // 4. Verify code match
    if (otpRecord.code !== cleanCode) {
      await prisma.emailOtp.update({
        where: { id: otpRecord.id },
        data: { attempts: { increment: 1 } },
      });
      const remaining = 4 - otpRecord.attempts;
      throw new AppError(
        `Incorrect verification code. ${remaining > 0 ? `${remaining} attempts remaining.` : "Code invalidated."}`,
        "INVALID_OTP",
        400
      );
    }

    // 5. Successful match: Mark OTP as verified and mark User.emailVerified
    await prisma.emailOtp.update({
      where: { id: otpRecord.id },
      data: { verified: true },
    });

    await prisma.user.updateMany({
      where: { email: cleanEmail },
      data: { emailVerified: new Date() },
    });

    return {
      success: true,
      message: "Email verified successfully.",
    };
  }
}
