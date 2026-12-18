import crypto from "crypto";
import { cookies } from "next/headers";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError, NotFoundError } from "@/lib/exceptions";
import {
  isProductionEmailRuntime,
  sendSuperAdminAccessOtpEmail,
} from "@/lib/email";

export const SUPER_ADMIN_TRUSTED_DEVICES_KEY = "super_admin_trusted_devices";
export const SUPER_ADMIN_DEVICE_COOKIE = "ameer_sa_device";
export const SUPER_ADMIN_DEVICE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365 * 5; // 5 years (until revoked)
export const SUPER_ADMIN_OTP_COOLDOWN_SECONDS = 60;
export const SUPER_ADMIN_OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const SUPER_ADMIN_OTP_MAX_ATTEMPTS = 5;
const DEVICE_LAST_ACTIVE_THROTTLE_MS = 5 * 60 * 1000; // 5 minutes
const DEFAULT_SUPER_ADMIN_ALERT_EMAIL = "developer.aipk@gmail.com";

export interface TrustedSuperAdminDevice {
  id: string;
  tokenHash: string;
  userId: string;
  userName: string | null;
  userEmail: string;
  role: Role;
  deviceLabel: string;
  userAgent: string;
  ipAddress: string;
  verifiedAt: string;
  lastActiveAt: string;
}

export interface PublicTrustedSuperAdminDevice {
  id: string;
  userId: string;
  userName: string | null;
  userEmail: string;
  role: Role;
  deviceLabel: string;
  userAgent: string;
  ipAddress: string;
  verifiedAt: string;
  lastActiveAt: string;
  isCurrentDevice: boolean;
}

export interface SuperAdminSecurityAuditEntry {
  id: string;
  action: string;
  entityId: string;
  ipAddress: string | null;
  userAgent: string | null;
  deviceLabel: string | null;
  targetEmail: string | null;
  targetName: string | null;
  createdAt: string;
  actorName: string | null;
  actorEmail: string | null;
}

function cleanEnvValue(value: string | undefined): string {
  const trimmed = (value || "").trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

/**
 * Blocks generic store-settings APIs from reading or overwriting security keys.
 */
export function isProtectedSettingKey(key: string): boolean {
  return key.trim().toLowerCase().startsWith("super_admin_");
}

/**
 * Returns the recipient email that receives Super Admin portal OTP verification codes.
 */
export function getSuperAdminAlertEmail(): string {
  const configured = cleanEnvValue(process.env.SUPER_ADMIN_ALERT_EMAIL);
  if (configured && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(configured)) {
    return configured.toLowerCase();
  }
  return DEFAULT_SUPER_ADMIN_ALERT_EMAIL;
}

/**
 * Masks an email for UI display while remaining recognizable to the owner.
 * Example: developer.aipk@gmail.com -> dev***k@gmail.com
 */
export function maskEmailAddress(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  if (local.length <= 2) return `${local[0]}***@${domain}`;
  if (local.length <= 5) return `${local.slice(0, 2)}***@${domain}`;
  return `${local.slice(0, 3)}***${local.slice(-1)}@${domain}`;
}

export function getSuperAdminOtpNamespace(userId: string): string {
  return `superadmin-otp:${userId}`;
}

export function hashDeviceToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function generateDeviceToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

function safeTimingEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Parses a User-Agent string into a concise human-readable device/browser label.
 */
export function parseDeviceLabel(userAgent: string | null | undefined): string {
  const ua = (userAgent || "").trim();
  if (!ua) return "Unknown Device";

  let browser = "Browser";
  if (/Edg\//i.test(ua)) browser = "Edge";
  else if (/OPR\/|Opera/i.test(ua)) browser = "Opera";
  else if (/SamsungBrowser/i.test(ua)) browser = "Samsung Internet";
  else if (/CriOS|Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = "Chrome";
  else if (/FxiOS|Firefox\//i.test(ua)) browser = "Firefox";
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = "Safari";

  let os = "Unknown OS";
  if (/iPhone/i.test(ua)) os = "iPhone";
  else if (/iPad/i.test(ua)) os = "iPad";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/Windows NT/i.test(ua)) os = "Windows";
  else if (/Mac OS X|Macintosh/i.test(ua)) os = "macOS";
  else if (/CrOS/i.test(ua)) os = "ChromeOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  return `${browser} on ${os}`;
}

export function getClientIpFromHeaders(headersList: {
  get(name: string): string | null;
}): string {
  const forwarded = headersList.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = headersList.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  const cfIp = headersList.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp.slice(0, 64);
  return "Unknown";
}

export function getDeviceCookieOptions() {
  return {
    name: SUPER_ADMIN_DEVICE_COOKIE,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isProductionEmailRuntime(),
    path: "/",
    maxAge: SUPER_ADMIN_DEVICE_COOKIE_MAX_AGE,
  };
}

export function parseTrustedDevicesJson(
  raw: string | null | undefined
): TrustedSuperAdminDevice[] {
  if (!raw || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: TrustedSuperAdminDevice[] = [];
    for (const item of parsed) {
      if (
        item &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.tokenHash === "string" &&
        item.tokenHash.length === 64 &&
        typeof item.userId === "string" &&
        typeof item.userEmail === "string"
      ) {
        valid.push({
          id: item.id,
          tokenHash: item.tokenHash,
          userId: item.userId,
          userName: typeof item.userName === "string" ? item.userName : null,
          userEmail: item.userEmail,
          role: (item.role as Role) || "SUPER_ADMIN",
          deviceLabel:
            typeof item.deviceLabel === "string" && item.deviceLabel.trim()
              ? item.deviceLabel
              : parseDeviceLabel(item.userAgent),
          userAgent: typeof item.userAgent === "string" ? item.userAgent : "",
          ipAddress:
            typeof item.ipAddress === "string" && item.ipAddress.trim()
              ? item.ipAddress
              : "Unknown",
          verifiedAt:
            typeof item.verifiedAt === "string"
              ? item.verifiedAt
              : new Date().toISOString(),
          lastActiveAt:
            typeof item.lastActiveAt === "string"
              ? item.lastActiveAt
              : new Date().toISOString(),
        });
      }
    }
    return valid;
  } catch {
    return [];
  }
}

export function toPublicTrustedDevice(
  device: TrustedSuperAdminDevice,
  currentTokenHash: string | null
): PublicTrustedSuperAdminDevice {
  return {
    id: device.id,
    userId: device.userId,
    userName: device.userName,
    userEmail: device.userEmail,
    role: device.role,
    deviceLabel: device.deviceLabel,
    userAgent: device.userAgent,
    ipAddress: device.ipAddress,
    verifiedAt: device.verifiedAt,
    lastActiveAt: device.lastActiveAt,
    isCurrentDevice: Boolean(
      currentTokenHash && safeTimingEqualStrings(device.tokenHash, currentTokenHash)
    ),
  };
}

export async function getTrustedDevices(): Promise<TrustedSuperAdminDevice[]> {
  const setting = await prisma.storeSetting.findUnique({
    where: { key: SUPER_ADMIN_TRUSTED_DEVICES_KEY },
    select: { value: true },
  });
  return parseTrustedDevicesJson(setting?.value);
}

async function saveTrustedDevices(
  devices: TrustedSuperAdminDevice[]
): Promise<void> {
  const value = JSON.stringify(devices);
  await prisma.storeSetting.upsert({
    where: { key: SUPER_ADMIN_TRUSTED_DEVICES_KEY },
    create: {
      key: SUPER_ADMIN_TRUSTED_DEVICES_KEY,
      value,
      description:
        "SHA-256 hashed trusted browser tokens authorized for the Super Admin portal.",
      isPublic: false,
    },
    update: {
      value,
      isPublic: false,
    },
  });
}

export async function getCurrentDeviceTokenHash(): Promise<string | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SUPER_ADMIN_DEVICE_COOKIE)?.value?.trim();
  if (!rawToken || rawToken.length < 20) return null;
  return hashDeviceToken(rawToken);
}

/**
 * Checks whether the current browser cookie matches an active, non-revoked trusted device
 * record belonging strictly to the given SUPER_ADMIN userId.
 */
export async function verifySuperAdminDeviceCookie(
  userId: string,
  options?: {
    touchLastActive?: boolean;
    ipAddress?: string;
    userAgent?: string;
  }
): Promise<TrustedSuperAdminDevice | null> {
  const tokenHash = await getCurrentDeviceTokenHash();
  if (!tokenHash) return null;

  const devices = await getTrustedDevices();
  const match = devices.find(
    (d) => d.userId === userId && safeTimingEqualStrings(d.tokenHash, tokenHash)
  );

  if (!match) return null;

  if (options?.touchLastActive) {
    const lastActiveTime = Date.parse(match.lastActiveAt);
    const shouldUpdate =
      Number.isNaN(lastActiveTime) ||
      Date.now() - lastActiveTime > DEVICE_LAST_ACTIVE_THROTTLE_MS;

    if (shouldUpdate) {
      try {
        // Re-read immediately before saving so a concurrent revoke never gets overwritten
        const freshDevices = await getTrustedDevices();
        const idx = freshDevices.findIndex(
          (d) =>
            d.id === match.id &&
            d.userId === userId &&
            safeTimingEqualStrings(d.tokenHash, tokenHash)
        );
        if (idx !== -1) {
          const next = [...freshDevices];
          next[idx] = {
            ...next[idx],
            lastActiveAt: new Date().toISOString(),
            ...(options.ipAddress && options.ipAddress !== "Unknown"
              ? { ipAddress: options.ipAddress }
              : {}),
            ...(options.userAgent
              ? {
                  userAgent: options.userAgent.slice(0, 500),
                  deviceLabel: parseDeviceLabel(options.userAgent),
                }
              : {}),
          };
          await saveTrustedDevices(next);
          return next[idx];
        }
      } catch (err) {
        console.error("[SUPER_ADMIN_SECURITY] Failed to update lastActiveAt:", err);
      }
    }
  }

  return match;
}

export async function getPublicTrustedDevices(
  currentTokenHash: string | null
): Promise<PublicTrustedSuperAdminDevice[]> {
  const devices = await getTrustedDevices();
  return devices
    .map((d) => toPublicTrustedDevice(d, currentTokenHash))
    .sort((a, b) => Date.parse(b.lastActiveAt) - Date.parse(a.lastActiveAt));
}

export async function getSuperAdminSecurityAuditLogs(
  limit = 20
): Promise<SuperAdminSecurityAuditEntry[]> {
  const logs = await prisma.auditLog.findMany({
    where: {
      action: {
        in: [
          "SUPER_ADMIN_PORTAL_OTP_SENT",
          "SUPER_ADMIN_DEVICE_VERIFIED",
          "SUPER_ADMIN_DEVICE_REVOKED",
        ],
      },
    },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      user: { select: { name: true, email: true } },
    },
  });

  return logs.map((log) => {
    const newState =
      log.newState && typeof log.newState === "object" && !Array.isArray(log.newState)
        ? (log.newState as Record<string, unknown>)
        : null;
    const prevState =
      log.previousState &&
      typeof log.previousState === "object" &&
      !Array.isArray(log.previousState)
        ? (log.previousState as Record<string, unknown>)
        : null;
    const meta = newState || prevState;

    return {
      id: log.id,
      action: log.action,
      entityId: log.entityId,
      ipAddress: log.ipAddress,
      userAgent: log.userAgent,
      deviceLabel:
        typeof meta?.deviceLabel === "string"
          ? meta.deviceLabel
          : parseDeviceLabel(log.userAgent),
      targetEmail:
        typeof meta?.userEmail === "string" ? meta.userEmail : null,
      targetName: typeof meta?.userName === "string" ? meta.userName : null,
      createdAt: log.createdAt.toISOString(),
      actorName: log.user?.name || null,
      actorEmail: log.user?.email || null,
    };
  });
}

export async function getActiveSuperAdminOtpCooldown(
  userId: string
): Promise<{ cooldownSeconds: number; hasActiveOtp: boolean }> {
  const namespace = getSuperAdminOtpNamespace(userId);
  const latest = await prisma.emailOtp.findFirst({
    where: { email: namespace },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true, verified: true, expiresAt: true },
  });

  if (!latest) {
    return { cooldownSeconds: 0, hasActiveOtp: false };
  }

  const elapsedSec = Math.floor((Date.now() - latest.createdAt.getTime()) / 1000);
  const cooldownSeconds =
    elapsedSec < SUPER_ADMIN_OTP_COOLDOWN_SECONDS
      ? Math.max(1, SUPER_ADMIN_OTP_COOLDOWN_SECONDS - elapsedSec)
      : 0;
  const hasActiveOtp = !latest.verified && new Date() < latest.expiresAt;

  return { cooldownSeconds, hasActiveOtp };
}

export async function sendSuperAdminAccessOtp(params: {
  userId: string;
  userName?: string | null;
  userEmail: string;
  deviceLabel: string;
  userAgent: string;
  ipAddress: string;
}) {
  const namespace = getSuperAdminOtpNamespace(params.userId);
  const alertEmail = getSuperAdminAlertEmail();

  // 1. Cooldown check against spamming owner inbox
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
      `A verification code was just sent. Please wait ${waitSeconds} seconds before requesting a new code.`,
      "COOLDOWN_ACTIVE",
      429,
      { retryAfterSeconds: waitSeconds }
    );
  }

  // 2. Generate cryptographically secure 6-digit OTP
  const otp = crypto.randomInt(100000, 1000000).toString();
  const expiresAt = new Date(Date.now() + SUPER_ADMIN_OTP_TTL_MS);

  // 3. Invalidate previous active OTPs for this admin
  await prisma.emailOtp.updateMany({
    where: { email: namespace, verified: false },
    data: { verified: true },
  });

  // 4. Persist new OTP record
  const otpRecord = await prisma.emailOtp.create({
    data: {
      email: namespace,
      code: otp,
      expiresAt,
      verified: false,
      attempts: 0,
    },
  });

  // 5. Dispatch email to developer.aipk@gmail.com (or SUPER_ADMIN_ALERT_EMAIL)
  const mailResult = await sendSuperAdminAccessOtpEmail({
    to: alertEmail,
    adminName: params.userName,
    adminEmail: params.userEmail,
    deviceLabel: params.deviceLabel,
    ipAddress: params.ipAddress,
    otp,
  });

  if (!mailResult.success) {
    await prisma.emailOtp.delete({ where: { id: otpRecord.id } }).catch(() => {});
    throw new AppError(
      mailResult.error ||
        "Could not send the Super Admin verification email. Please verify SMTP settings.",
      mailResult.errorCode || "EMAIL_SEND_FAILED",
      502
    );
  }

  await prisma.auditLog
    .create({
      data: {
        userId: params.userId,
        action: "SUPER_ADMIN_PORTAL_OTP_SENT",
        entityType: "SuperAdminAccess",
        entityId: params.userId,
        newState: {
          userEmail: params.userEmail,
          userName: params.userName || null,
          deviceLabel: params.deviceLabel,
          alertEmail: maskEmailAddress(alertEmail),
        },
        ipAddress: params.ipAddress,
        userAgent: params.userAgent.slice(0, 500),
      },
    })
    .catch((err) => {
      console.error("[SUPER_ADMIN_SECURITY] Failed to log OTP send:", err);
    });

  const isDevSimulation =
    Boolean(mailResult.simulated) && !isProductionEmailRuntime();

  return {
    success: true,
    sentTo: maskEmailAddress(alertEmail),
    cooldownSeconds: SUPER_ADMIN_OTP_COOLDOWN_SECONDS,
    simulated: isDevSimulation,
    devOtp: isDevSimulation ? otp : undefined,
    message: `A 6-digit verification code has been sent to ${maskEmailAddress(alertEmail)}.`,
  };
}

export async function verifySuperAdminAccessOtp(params: {
  userId: string;
  userName?: string | null;
  userEmail: string;
  role: Role;
  code: string;
  deviceLabel: string;
  userAgent: string;
  ipAddress: string;
}) {
  const namespace = getSuperAdminOtpNamespace(params.userId);
  const cleanCode = params.code.trim().replace(/\s+/g, "");

  if (!/^\d{6}$/.test(cleanCode)) {
    throw new AppError(
      "Please enter a valid 6-digit verification code.",
      "INVALID_CODE_FORMAT",
      400
    );
  }

  const otpRecord = await prisma.emailOtp.findFirst({
    where: { email: namespace, verified: false },
    orderBy: { createdAt: "desc" },
  });

  if (!otpRecord) {
    throw new AppError(
      "No active verification code found. Please click Resend Code.",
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
      "This verification code has expired. Please request a new code.",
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
      "Too many failed attempts. This code is invalidated. Please request a new one.",
      "TOO_MANY_ATTEMPTS",
      429
    );
  }

  if (!safeTimingEqualStrings(otpRecord.code, cleanCode)) {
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
        ? `Incorrect verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
        : "Incorrect verification code. Code invalidated — please request a new code.",
      "INVALID_OTP",
      400
    );
  }

  // Mark OTP consumed before registering device
  await prisma.emailOtp.update({
    where: { id: otpRecord.id },
    data: { verified: true },
  });

  const rawToken = generateDeviceToken();
  const tokenHash = hashDeviceToken(rawToken);
  const nowIso = new Date().toISOString();

  const newDevice: TrustedSuperAdminDevice = {
    id: crypto.randomUUID(),
    tokenHash,
    userId: params.userId,
    userName: params.userName || null,
    userEmail: params.userEmail,
    role: params.role,
    deviceLabel: params.deviceLabel,
    userAgent: params.userAgent.slice(0, 500),
    ipAddress: params.ipAddress,
    verifiedAt: nowIso,
    lastActiveAt: nowIso,
  };

  // Replace existing entry only if same cookie somehow re-verified; otherwise append
  const existing = await getTrustedDevices();
  const nextDevices = [...existing, newDevice];
  // Cap at 50 most recent devices to keep store_settings row compact
  const trimmed =
    nextDevices.length > 50
      ? nextDevices
          .sort((a, b) => Date.parse(b.lastActiveAt) - Date.parse(a.lastActiveAt))
          .slice(0, 50)
      : nextDevices;

  await saveTrustedDevices(trimmed);

  await prisma.auditLog
    .create({
      data: {
        userId: params.userId,
        action: "SUPER_ADMIN_DEVICE_VERIFIED",
        entityType: "SuperAdminAccess",
        entityId: newDevice.id,
        newState: {
          userEmail: params.userEmail,
          userName: params.userName || null,
          deviceLabel: params.deviceLabel,
        },
        ipAddress: params.ipAddress,
        userAgent: params.userAgent.slice(0, 500),
      },
    })
    .catch((err) => {
      console.error("[SUPER_ADMIN_SECURITY] Failed to log verification:", err);
    });

  return {
    rawToken,
    device: toPublicTrustedDevice(newDevice, tokenHash),
  };
}

export async function revokeTrustedDevice(
  deviceId: string,
  revokedByUserId: string,
  meta?: { ipAddress?: string; userAgent?: string; currentTokenHash?: string | null }
): Promise<{ removed: PublicTrustedSuperAdminDevice; wasCurrentDevice: boolean }> {
  const devices = await getTrustedDevices();
  const target = devices.find((d) => d.id === deviceId);

  if (!target) {
    throw new NotFoundError("Trusted device record not found.");
  }

  const remaining = devices.filter((d) => d.id !== deviceId);
  await saveTrustedDevices(remaining);

  const wasCurrentDevice = Boolean(
    meta?.currentTokenHash &&
      safeTimingEqualStrings(target.tokenHash, meta.currentTokenHash)
  );

  await prisma.auditLog
    .create({
      data: {
        userId: revokedByUserId,
        action: "SUPER_ADMIN_DEVICE_REVOKED",
        entityType: "SuperAdminAccess",
        entityId: target.id,
        previousState: {
          userId: target.userId,
          userEmail: target.userEmail,
          userName: target.userName,
          deviceLabel: target.deviceLabel,
          ipAddress: target.ipAddress,
        },
        ipAddress: meta?.ipAddress || null,
        userAgent: meta?.userAgent?.slice(0, 500) || null,
      },
    })
    .catch((err) => {
      console.error("[SUPER_ADMIN_SECURITY] Failed to log revoke:", err);
    });

  return {
    removed: toPublicTrustedDevice(target, meta?.currentTokenHash || null),
    wasCurrentDevice,
  };
}
