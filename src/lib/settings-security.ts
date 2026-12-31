import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/exceptions";
import {
  getSuperAdminAlertEmail,
  maskEmailAddress,
  SUPER_ADMIN_OTP_COOLDOWN_SECONDS,
  SUPER_ADMIN_OTP_MAX_ATTEMPTS,
  SUPER_ADMIN_OTP_TTL_MS,
} from "@/lib/super-admin-security";
import {
  isProductionEmailRuntime,
  sendBankSettingsApprovalOtpEmail,
} from "@/lib/email";

export const SETTING_FIELD_LABELS: Record<string, string> = {
  bank_name: "Bank Name",
  bank_account_title: "Bank Account Title",
  bank_account_number: "Bank Account Number",
  bank_iban: "Bank IBAN",
  bank_branch: "Bank Branch",
  jazzcash_account_number: "JazzCash Number",
  jazzcash_account_title: "JazzCash Account Title",
  easypaisa_account_number: "Easypaisa Number",
  easypaisa_account_title: "Easypaisa Account Title",
  free_delivery_nationwide_enabled: "Free Delivery Campaign Toggle",
  free_delivery_nationwide_start_date: "Free Delivery Start Date",
  free_delivery_nationwide_end_date: "Free Delivery End Date",
  free_delivery_nationwide_label: "Free Delivery Label",
  free_shipping_threshold: "Free Shipping Threshold",
};

/**
 * Payment receiver account keys require developer-email OTP verification before updating.
 */
export function isPaymentAccountSettingKey(key: string): boolean {
  const k = key.trim().toLowerCase();
  return (
    k.startsWith("bank_") ||
    k.startsWith("jazzcash_") ||
    k.startsWith("easypaisa_")
  );
}

/**
 * Delivery pricing & free-delivery campaign keys require a team member's personal T-PIN.
 */
export function isDeliveryPricingSettingKey(key: string): boolean {
  const k = key.trim().toLowerCase();
  return (
    k.startsWith("free_delivery_") ||
    k.startsWith("free_shipping_") ||
    k.startsWith("shipping_") ||
    k.startsWith("delivery_")
  );
}

export function getBankSettingsOtpNamespace(userId: string): string {
  return `bank-settings-otp:${userId}`;
}

function safeTimingEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Sends a single-use 6-digit approval OTP to the developer/owner alert email
 * (developer.aipk@gmail.com or SUPER_ADMIN_ALERT_EMAIL) before changing Bank/JazzCash/Easypaisa details.
 */
export async function sendBankSettingsApprovalOtp(params: {
  userId: string;
  userName?: string | null;
  userEmail: string;
  changes: { key: string; newValue: string }[];
  deviceLabel: string;
  ipAddress: string;
  userAgent?: string;
}) {
  const alertEmail = getSuperAdminAlertEmail();
  const validChanges = params.changes.filter((c) =>
    isPaymentAccountSettingKey(c.key)
  );

  if (validChanges.length === 0) {
    throw new AppError(
      "No bank or wallet fields were provided for OTP verification.",
      "BAD_REQUEST",
      400
    );
  }

  const namespace = getBankSettingsOtpNamespace(params.userId);

  const recentOtp = await prisma.emailOtp.findFirst({
    where: {
      email: namespace,
      createdAt: {
        gte: new Date(Date.now() - SUPER_ADMIN_OTP_COOLDOWN_SECONDS * 1000),
      },
    },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });

  if (recentOtp) {
    const waitSeconds = Math.max(
      1,
      SUPER_ADMIN_OTP_COOLDOWN_SECONDS -
        Math.floor((Date.now() - recentOtp.createdAt.getTime()) / 1000)
    );
    throw new AppError(
      `An approval OTP was just sent. Please wait ${waitSeconds} seconds before resending.`,
      "COOLDOWN_ACTIVE",
      429,
      { retryAfterSeconds: waitSeconds }
    );
  }

  // Load current values so the owner sees Old -> New clearly in the approval email
  const existingRows = await prisma.storeSetting.findMany({
    where: { key: { in: validChanges.map((c) => c.key) } },
    select: { key: true, value: true },
  });
  const existingMap = new Map(existingRows.map((r) => [r.key, r.value]));

  const summary = validChanges.map((c) => ({
    label: SETTING_FIELD_LABELS[c.key] || c.key,
    oldValue: existingMap.get(c.key) || "(not set)",
    newValue: c.newValue || "(empty)",
  }));

  const otp = crypto.randomInt(100000, 1000000).toString();
  const expiresAt = new Date(Date.now() + SUPER_ADMIN_OTP_TTL_MS);

  await prisma.emailOtp.updateMany({
    where: { email: namespace, verified: false },
    data: { verified: true },
  });

  const otpRecord = await prisma.emailOtp.create({
    data: {
      email: namespace,
      code: otp,
      expiresAt,
      verified: false,
      attempts: 0,
    },
  });

  const mailResult = await sendBankSettingsApprovalOtpEmail({
    to: alertEmail,
    requestedByName: params.userName,
    requestedByEmail: params.userEmail,
    changes: summary,
    deviceLabel: params.deviceLabel,
    ipAddress: params.ipAddress,
    otp,
  });

  if (!mailResult.success) {
    await prisma.emailOtp.delete({ where: { id: otpRecord.id } }).catch(() => {});
    throw new AppError(
      mailResult.error ||
        "Could not send the bank settings OTP email. Please verify SMTP settings.",
      mailResult.errorCode || "EMAIL_SEND_FAILED",
      502
    );
  }

  await prisma.auditLog
    .create({
      data: {
        userId: params.userId,
        action: "BANK_SETTINGS_OTP_SENT",
        entityType: "StoreSetting",
        entityId: params.userId,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent?.slice(0, 500) || null,
        newState: {
          keys: validChanges.map((c) => c.key),
          sentTo: maskEmailAddress(alertEmail),
          deviceLabel: params.deviceLabel,
        },
      },
    })
    .catch((err) => console.error("[BANK_OTP] Audit log error:", err));

  const isDevSimulation =
    Boolean(mailResult.simulated) && !isProductionEmailRuntime();

  return {
    sentTo: maskEmailAddress(alertEmail),
    cooldownSeconds: SUPER_ADMIN_OTP_COOLDOWN_SECONDS,
    simulated: isDevSimulation,
    devOtp: isDevSimulation ? otp : undefined,
    message: `6-digit approval OTP sent to ${maskEmailAddress(alertEmail)}.`,
  };
}

/**
 * Verifies and atomically consumes a single-use developer-email OTP before saving bank/wallet changes.
 */
export async function verifyAndConsumeBankSettingsApprovalOtp(params: {
  userId: string;
  code: unknown;
}) {
  const cleanCode =
    typeof params.code === "string" ? params.code.trim().replace(/\s+/g, "") : "";

  if (!/^\d{6}$/.test(cleanCode)) {
    throw new AppError(
      "Developer email approval OTP (6 digits) is required to update bank or wallet account details.",
      "BANK_OTP_REQUIRED",
      403
    );
  }

  const namespace = getBankSettingsOtpNamespace(params.userId);
  const otpRecord = await prisma.emailOtp.findFirst({
    where: { email: namespace, verified: false },
    orderBy: { createdAt: "desc" },
  });

  if (!otpRecord) {
    throw new AppError(
      "No active bank settings OTP found. Please click Send OTP first.",
      "OTP_NOT_FOUND",
      404
    );
  }

  if (new Date() > otpRecord.expiresAt) {
    await prisma.emailOtp.update({
      where: { id: otpRecord.id },
      data: { verified: true },
    });
    throw new AppError(
      "This approval OTP has expired. Please request a new OTP.",
      "OTP_EXPIRED",
      400
    );
  }

  if (otpRecord.attempts >= SUPER_ADMIN_OTP_MAX_ATTEMPTS) {
    await prisma.emailOtp.update({
      where: { id: otpRecord.id },
      data: { verified: true },
    });
    throw new AppError(
      "Too many wrong OTP attempts. Code invalidated — please request a new OTP.",
      "TOO_MANY_ATTEMPTS",
      429
    );
  }

  if (!safeTimingEqual(otpRecord.code, cleanCode)) {
    const nextAttempts = otpRecord.attempts + 1;
    await prisma.emailOtp.update({
      where: { id: otpRecord.id },
      data: {
        attempts: nextAttempts,
        ...(nextAttempts >= SUPER_ADMIN_OTP_MAX_ATTEMPTS ? { verified: true } : {}),
      },
    });
    const remaining = SUPER_ADMIN_OTP_MAX_ATTEMPTS - nextAttempts;
    throw new AppError(
      remaining > 0
        ? `Incorrect OTP code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
        : "Incorrect OTP code. Code invalidated — please request a new OTP.",
      "INVALID_OTP",
      400
    );
  }

  const consumed = await prisma.emailOtp.updateMany({
    where: { id: otpRecord.id, verified: false },
    data: { verified: true },
  });
  if (consumed.count !== 1) {
    throw new AppError(
      "This OTP code has already been used. Please request a new OTP.",
      "OTP_ALREADY_USED",
      409
    );
  }
}
