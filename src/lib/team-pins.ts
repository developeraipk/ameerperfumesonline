import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { AppError, NotFoundError } from "@/lib/exceptions";
import { rateLimit } from "@/lib/rate-limit";
import {
  getSuperAdminAlertEmail,
  maskEmailAddress,
  SUPER_ADMIN_OTP_COOLDOWN_SECONDS,
  SUPER_ADMIN_OTP_MAX_ATTEMPTS,
  SUPER_ADMIN_OTP_TTL_MS,
} from "@/lib/super-admin-security";
import {
  isProductionEmailRuntime,
  sendTeamPinApprovalOtpEmail,
} from "@/lib/email";

export const SUPER_ADMIN_TEAM_MEMBERS_KEY = "super_admin_team_members";
const TPIN_SALT_ROUNDS = 10;
export const TPIN_REGEX = /^\d{4,6}$/;

export interface StoredTeamMember {
  id: string;
  name: string;
  roleTitle: string;
  phone: string | null;
  pinHash: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublicTeamMember {
  id: string;
  name: string;
  roleTitle: string;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TeamPinActor {
  id: string;
  name: string;
  roleTitle: string;
  verifiedViaPin: boolean;
}

export interface TeamActionLogEntry {
  id: string;
  action: string;
  orderId: string;
  orderNumber: string | null;
  amount: number | null;
  teamMemberId: string | null;
  teamMemberName: string;
  teamMemberRole: string | null;
  verifiedViaPin: boolean;
  note: string | null;
  ipAddress: string | null;
  createdAt: string;
}

export interface TeamMemberStats {
  memberId: string;
  memberName: string;
  roleTitle: string;
  isActive: boolean;
  totalActions: number;
  confirmedCodCount: number;
  paidConfirmedCount: number;
  convertedToCodCount: number;
  codReceivedCount: number;
  paymentActionsCount: number;
  cancelledCount: number;
  totalValueVerified: number;
}

export async function hashTeamPin(pin: string): Promise<string> {
  return bcrypt.hash(pin, TPIN_SALT_ROUNDS);
}

export async function verifyTeamPinHash(pin: string, hash: string): Promise<boolean> {
  return bcrypt.compare(pin, hash);
}

export function parseTeamMembersJson(raw: string | null | undefined): StoredTeamMember[] {
  if (!raw || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: StoredTeamMember[] = [];
    for (const item of parsed) {
      if (
        item &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.name === "string" &&
        typeof item.pinHash === "string" &&
        item.pinHash.length > 10
      ) {
        valid.push({
          id: item.id,
          name: item.name.trim(),
          roleTitle:
            typeof item.roleTitle === "string" && item.roleTitle.trim()
              ? item.roleTitle.trim()
              : "Super Admin Team",
          phone: typeof item.phone === "string" && item.phone.trim() ? item.phone.trim() : null,
          pinHash: item.pinHash,
          isActive: item.isActive !== false,
          createdAt:
            typeof item.createdAt === "string" ? item.createdAt : new Date().toISOString(),
          updatedAt:
            typeof item.updatedAt === "string" ? item.updatedAt : new Date().toISOString(),
        });
      }
    }
    return valid;
  } catch {
    return [];
  }
}

export function toPublicTeamMember(m: StoredTeamMember): PublicTeamMember {
  return {
    id: m.id,
    name: m.name,
    roleTitle: m.roleTitle,
    phone: m.phone,
    isActive: m.isActive,
    createdAt: m.createdAt,
    updatedAt: m.updatedAt,
  };
}

export async function getStoredTeamMembers(): Promise<StoredTeamMember[]> {
  const setting = await prisma.storeSetting.findUnique({
    where: { key: SUPER_ADMIN_TEAM_MEMBERS_KEY },
    select: { value: true },
  });
  return parseTeamMembersJson(setting?.value);
}

async function saveStoredTeamMembers(members: StoredTeamMember[]): Promise<void> {
  const value = JSON.stringify(members);
  await prisma.storeSetting.upsert({
    where: { key: SUPER_ADMIN_TEAM_MEMBERS_KEY },
    create: {
      key: SUPER_ADMIN_TEAM_MEMBERS_KEY,
      value,
      description: "Hashed personal T-PIN profiles for Super Admin team members.",
      isPublic: false,
    },
    update: {
      value,
      isPublic: false,
    },
  });
}

export async function getTeamPinStatus() {
  const members = await getStoredTeamMembers();
  const activeMembers = members.filter((m) => m.isActive);
  return {
    enabled: activeMembers.length > 0,
    activeCount: activeMembers.length,
    totalCount: members.length,
    members: activeMembers.map((m) => ({
      id: m.id,
      name: m.name,
      roleTitle: m.roleTitle,
    })),
  };
}

/**
 * Verifies a team member's personal T-PIN before executing sensitive Super Admin order actions.
 * - Strictly mandatory at ALL times — even when 0 active team members exist.
 *   If no active team member has been created yet, blocks order actions with 403 TPIN_SETUP_REQUIRED
 *   so an unattended Super Admin session can never confirm, modify payment, or cancel orders.
 * - Owner recovery remains safe because /admin/team-pins uses Super Admin OTP device verification.
 */
export async function verifySuperAdminActionPin(params: {
  pin?: unknown;
  memberId?: unknown;
  sessionUser: { id: string; name?: string | null; email: string };
  clientIp?: string;
}): Promise<TeamPinActor> {
  const members = await getStoredTeamMembers();
  const activeMembers = members.filter((m) => m.isActive);

  if (activeMembers.length === 0) {
    throw new AppError(
      "T-PIN is mandatory for all order actions. Please go to Settings → Team & T-PIN and add at least one active team member with a personal 4–6 digit T-PIN first.",
      "TPIN_SETUP_REQUIRED",
      403
    );
  }

  const rlKey = `tpin:${params.sessionUser.id}:${params.clientIp || "local"}`;
  const rl = rateLimit(rlKey, 10, 5 * 60 * 1000);
  if (!rl.success) {
    throw new AppError(
      "Too many invalid T-PIN attempts. Please wait 5 minutes and try again.",
      "TPIN_RATE_LIMITED",
      429
    );
  }

  const cleanPin = typeof params.pin === "string" ? params.pin.trim() : "";
  if (!cleanPin || !TPIN_REGEX.test(cleanPin)) {
    throw new AppError(
      "Please enter your valid 4 to 6 digit personal T-PIN to complete this action.",
      "TPIN_REQUIRED",
      403
    );
  }

  const targetMemberId =
    typeof params.memberId === "string" && params.memberId.trim()
      ? params.memberId.trim()
      : null;

  if (targetMemberId) {
    const member = activeMembers.find((m) => m.id === targetMemberId);
    if (!member) {
      throw new AppError(
        "Selected team member is inactive or not found.",
        "INVALID_TPIN",
        403
      );
    }
    const ok = await verifyTeamPinHash(cleanPin, member.pinHash);
    if (!ok) {
      throw new AppError(
        "Incorrect T-PIN for the selected team member.",
        "INVALID_TPIN",
        403
      );
    }
    return {
      id: member.id,
      name: member.name,
      roleTitle: member.roleTitle,
      verifiedViaPin: true,
    };
  }

  for (const member of activeMembers) {
    const ok = await verifyTeamPinHash(cleanPin, member.pinHash);
    if (ok) {
      return {
        id: member.id,
        name: member.name,
        roleTitle: member.roleTitle,
        verifiedViaPin: true,
      };
    }
  }

  throw new AppError(
    "Invalid T-PIN. Please verify your personal 4–6 digit PIN and try again.",
    "INVALID_TPIN",
    403
  );
}

export function getTeamPinOtpNamespace(params: {
  userId: string;
  purpose: "create" | "reset";
  targetMemberId?: string;
}): string {
  if (params.purpose === "reset") {
    return `tpin-otp:${params.userId}:reset:${(params.targetMemberId || "").trim()}`;
  }
  return `tpin-otp:${params.userId}:create`;
}

function safeTimingEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Sends a single-use 6-digit approval OTP to the developer/owner alert email
 * (developer.aipk@gmail.com or SUPER_ADMIN_ALERT_EMAIL) before creating or resetting any T-PIN.
 */
export async function sendTeamPinApprovalOtp(params: {
  userId: string;
  userName?: string | null;
  userEmail: string;
  purpose: "create" | "reset";
  targetName: string;
  targetRole?: string | null;
  targetMemberId?: string;
  deviceLabel: string;
  ipAddress: string;
  userAgent?: string;
}) {
  const alertEmail = getSuperAdminAlertEmail();
  const targetName = params.targetName.trim().slice(0, 80);

  if (params.purpose === "reset") {
    if (!params.targetMemberId?.trim()) {
      throw new AppError("Target team member is required for T-PIN reset.", "BAD_REQUEST", 400);
    }
    const members = await getStoredTeamMembers();
    const target = members.find((m) => m.id === params.targetMemberId);
    if (!target) {
      throw new NotFoundError("Team member not found.");
    }
  } else if (targetName.length < 2) {
    throw new AppError(
      "Enter the team member's name before requesting the approval OTP.",
      "BAD_REQUEST",
      400
    );
  }

  const namespace = getTeamPinOtpNamespace({
    userId: params.userId,
    purpose: params.purpose,
    targetMemberId: params.targetMemberId,
  });

  // Cooldown per namespace to prevent inbox flooding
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

  const mailResult = await sendTeamPinApprovalOtpEmail({
    to: alertEmail,
    purpose: params.purpose,
    targetName: targetName || "Team Member",
    targetRole: params.targetRole,
    requestedByName: params.userName,
    requestedByEmail: params.userEmail,
    deviceLabel: params.deviceLabel,
    ipAddress: params.ipAddress,
    otp,
  });

  if (!mailResult.success) {
    await prisma.emailOtp.delete({ where: { id: otpRecord.id } }).catch(() => {});
    throw new AppError(
      mailResult.error ||
        "Could not send the T-PIN approval OTP email. Please verify SMTP settings.",
      mailResult.errorCode || "EMAIL_SEND_FAILED",
      502
    );
  }

  await prisma.auditLog
    .create({
      data: {
        userId: params.userId,
        action:
          params.purpose === "reset"
            ? "TEAM_PIN_RESET_OTP_SENT"
            : "TEAM_PIN_CREATE_OTP_SENT",
        entityType: "SuperAdminTeam",
        entityId: params.targetMemberId || params.userId,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent?.slice(0, 500) || null,
        newState: {
          purpose: params.purpose,
          targetName: targetName || null,
          targetRole: params.targetRole || null,
          sentTo: maskEmailAddress(alertEmail),
          deviceLabel: params.deviceLabel,
        },
      },
    })
    .catch((err) => console.error("[TEAM_PINS] OTP audit log error:", err));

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
 * Verifies and atomically consumes a single-use developer-email OTP for creating/resetting a T-PIN.
 */
export async function verifyAndConsumeTeamPinApprovalOtp(params: {
  userId: string;
  purpose: "create" | "reset";
  targetMemberId?: string;
  code: unknown;
}) {
  const cleanCode =
    typeof params.code === "string" ? params.code.trim().replace(/\s+/g, "") : "";

  if (!/^\d{6}$/.test(cleanCode)) {
    throw new AppError(
      "Developer email approval OTP (6 digits) is required before saving this T-PIN.",
      "TPIN_OTP_REQUIRED",
      403
    );
  }

  const namespace = getTeamPinOtpNamespace({
    userId: params.userId,
    purpose: params.purpose,
    targetMemberId: params.targetMemberId,
  });

  const otpRecord = await prisma.emailOtp.findFirst({
    where: { email: namespace, verified: false },
    orderBy: { createdAt: "desc" },
  });

  if (!otpRecord) {
    throw new AppError(
      "No active T-PIN approval OTP found. Please click Send OTP first.",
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

  // Atomically consume single-use OTP to prevent concurrent reuse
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

export async function assertUniquePin(pin: string, excludeMemberId?: string) {
  const members = await getStoredTeamMembers();
  for (const m of members) {
    if (excludeMemberId && m.id === excludeMemberId) continue;
    const matches = await verifyTeamPinHash(pin, m.pinHash);
    if (matches) {
      throw new AppError(
        "This T-PIN is already assigned to another team member. Choose a unique T-PIN.",
        "DUPLICATE_TPIN",
        409
      );
    }
  }
}

export async function createTeamMember(params: {
  name: string;
  roleTitle: string;
  phone?: string | null;
  pin: string;
  actorUserId: string;
  otpApproved?: boolean;
  ipAddress?: string;
  userAgent?: string;
}): Promise<PublicTeamMember> {
  const name = params.name.trim().slice(0, 80);
  const roleTitle = (params.roleTitle.trim() || "Super Admin Team").slice(0, 60);
  const phone = params.phone?.trim().slice(0, 30) || null;
  const pin = params.pin.trim();

  if (name.length < 2) {
    throw new AppError("Team member name must be at least 2 characters.", "BAD_REQUEST", 400);
  }
  if (!TPIN_REGEX.test(pin)) {
    throw new AppError("T-PIN must be 4 to 6 numeric digits (e.g. 4829).", "BAD_REQUEST", 400);
  }

  await assertUniquePin(pin);

  const members = await getStoredTeamMembers();
  const nowIso = new Date().toISOString();
  const created: StoredTeamMember = {
    id: crypto.randomUUID(),
    name,
    roleTitle,
    phone,
    pinHash: await hashTeamPin(pin),
    isActive: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  await saveStoredTeamMembers([...members, created]);

  await prisma.auditLog
    .create({
      data: {
        userId: params.actorUserId,
        action: "TEAM_MEMBER_CREATED",
        entityType: "SuperAdminTeam",
        entityId: created.id,
        ipAddress: params.ipAddress || null,
        userAgent: params.userAgent?.slice(0, 500) || null,
        newState: {
          name,
          roleTitle,
          phone,
          isActive: true,
          otpApproved: Boolean(params.otpApproved),
        },
      },
    })
    .catch((err) => console.error("[TEAM_PINS] Audit log error:", err));

  return toPublicTeamMember(created);
}

export async function updateTeamMember(params: {
  memberId: string;
  name?: string;
  roleTitle?: string;
  phone?: string | null;
  isActive?: boolean;
  newPin?: string;
  actorUserId: string;
  otpApproved?: boolean;
  ipAddress?: string;
  userAgent?: string;
}): Promise<PublicTeamMember> {
  const members = await getStoredTeamMembers();
  const idx = members.findIndex((m) => m.id === params.memberId);
  if (idx === -1) {
    throw new NotFoundError("Team member not found.");
  }

  const current = members[idx];
  let pinHash = current.pinHash;
  let pinChanged = false;

  if (params.newPin !== undefined && params.newPin.trim() !== "") {
    const cleanPin = params.newPin.trim();
    if (!TPIN_REGEX.test(cleanPin)) {
      throw new AppError("T-PIN must be 4 to 6 numeric digits.", "BAD_REQUEST", 400);
    }
    await assertUniquePin(cleanPin, current.id);
    pinHash = await hashTeamPin(cleanPin);
    pinChanged = true;
  }

  const updated: StoredTeamMember = {
    ...current,
    ...(params.name !== undefined && params.name.trim().length >= 2
      ? { name: params.name.trim().slice(0, 80) }
      : {}),
    ...(params.roleTitle !== undefined && params.roleTitle.trim()
      ? { roleTitle: params.roleTitle.trim().slice(0, 60) }
      : {}),
    ...(params.phone !== undefined
      ? { phone: params.phone?.trim().slice(0, 30) || null }
      : {}),
    ...(params.isActive !== undefined ? { isActive: params.isActive } : {}),
    pinHash,
    updatedAt: new Date().toISOString(),
  };

  const next = [...members];
  next[idx] = updated;
  await saveStoredTeamMembers(next);

  await prisma.auditLog
    .create({
      data: {
        userId: params.actorUserId,
        action: pinChanged ? "TEAM_MEMBER_PIN_RESET" : "TEAM_MEMBER_UPDATED",
        entityType: "SuperAdminTeam",
        entityId: updated.id,
        ipAddress: params.ipAddress || null,
        userAgent: params.userAgent?.slice(0, 500) || null,
        previousState: {
          name: current.name,
          roleTitle: current.roleTitle,
          isActive: current.isActive,
        },
        newState: {
          name: updated.name,
          roleTitle: updated.roleTitle,
          isActive: updated.isActive,
          pinChanged,
          ...(pinChanged ? { otpApproved: Boolean(params.otpApproved) } : {}),
        },
      },
    })
    .catch((err) => console.error("[TEAM_PINS] Audit log error:", err));

  return toPublicTeamMember(updated);
}

export async function deleteTeamMember(params: {
  memberId: string;
  actorUserId: string;
}): Promise<PublicTeamMember> {
  const members = await getStoredTeamMembers();
  const target = members.find((m) => m.id === params.memberId);
  if (!target) {
    throw new NotFoundError("Team member not found.");
  }

  await saveStoredTeamMembers(members.filter((m) => m.id !== params.memberId));

  await prisma.auditLog
    .create({
      data: {
        userId: params.actorUserId,
        action: "TEAM_MEMBER_DELETED",
        entityType: "SuperAdminTeam",
        entityId: target.id,
        previousState: {
          name: target.name,
          roleTitle: target.roleTitle,
          phone: target.phone,
        },
      },
    })
    .catch((err) => console.error("[TEAM_PINS] Audit log error:", err));

  return toPublicTeamMember(target);
}

/**
 * Loads immutable per-order team action audit trail + aggregated per-member performance stats.
 */
export async function getTeamMembersWithStatsAndLogs(params?: {
  memberId?: string;
  limit?: number;
}) {
  const [members, rawLogs] = await Promise.all([
    getStoredTeamMembers(),
    prisma.auditLog.findMany({
      where: {
        entityType: "Order",
        action: {
          in: [
            "ORDER_STATUS_UPDATE",
            "ORDER_CONVERTED_TO_COD",
            "ORDER_PAYMENT_UPDATE",
            "ORDER_CANCEL",
            "ORDER_COD_RECEIVED_VERIFIED",
            "ORDER_COD_HANDOVER_RETURNED",
            "ORDER_COD_HANDOVER_SUBMITTED",
          ],
        },
      },
      orderBy: { createdAt: "desc" },
      take: params?.limit ?? 300,
      include: {
        user: { select: { name: true, email: true } },
      },
    }),
  ]);

  const orderIds = Array.from(new Set(rawLogs.map((l) => l.entityId)));
  const ordersLookup =
    orderIds.length > 0
      ? await prisma.order.findMany({
          where: { id: { in: orderIds } },
          select: { id: true, orderNumber: true, totalAmount: true },
        })
      : [];
  const orderMap = new Map(ordersLookup.map((o) => [o.id, o]));

  const logs: TeamActionLogEntry[] = rawLogs.map((log) => {
    const newState =
      log.newState && typeof log.newState === "object" && !Array.isArray(log.newState)
        ? (log.newState as Record<string, unknown>)
        : {};
    const orderInfo = orderMap.get(log.entityId);

    const teamMemberId =
      typeof newState.teamMemberId === "string" ? newState.teamMemberId : null;
    const teamMemberName =
      typeof newState.teamMemberName === "string" && newState.teamMemberName.trim()
        ? newState.teamMemberName
        : log.user?.name || log.user?.email || "System";
    const teamMemberRole =
      typeof newState.teamMemberRole === "string" ? newState.teamMemberRole : null;
    const amountFromState =
      typeof newState.amount === "number" ? newState.amount : null;

    return {
      id: log.id,
      action: log.action,
      orderId: log.entityId,
      orderNumber:
        (typeof newState.orderNumber === "string" ? newState.orderNumber : null) ||
        orderInfo?.orderNumber ||
        null,
      amount:
        amountFromState !== null
          ? amountFromState
          : orderInfo
          ? Number(orderInfo.totalAmount)
          : null,
      teamMemberId,
      teamMemberName,
      teamMemberRole,
      verifiedViaPin: newState.verifiedViaPin === true,
      note:
        typeof newState.reason === "string"
          ? newState.reason
          : typeof newState.note === "string"
          ? newState.note
          : typeof newState.status === "string"
          ? `Status: ${newState.status}${
              typeof newState.paymentStatus === "string"
                ? ` · Payment: ${newState.paymentStatus}`
                : ""
            }`
          : null,
      ipAddress: log.ipAddress,
      createdAt: log.createdAt.toISOString(),
    };
  });

  // Aggregate per-member performance counters
  const statsMap = new Map<string, TeamMemberStats>();
  for (const m of members) {
    statsMap.set(m.id, {
      memberId: m.id,
      memberName: m.name,
      roleTitle: m.roleTitle,
      isActive: m.isActive,
      totalActions: 0,
      confirmedCodCount: 0,
      paidConfirmedCount: 0,
      convertedToCodCount: 0,
      codReceivedCount: 0,
      paymentActionsCount: 0,
      cancelledCount: 0,
      totalValueVerified: 0,
    });
  }

  for (let i = 0; i < logs.length; i++) {
    const entry = logs[i];
    const rawNewState =
      rawLogs[i].newState &&
      typeof rawLogs[i].newState === "object" &&
      !Array.isArray(rawLogs[i].newState)
        ? (rawLogs[i].newState as Record<string, unknown>)
        : {};
    if (!entry.teamMemberId) continue;

    let stat = statsMap.get(entry.teamMemberId);
    if (!stat) {
      stat = {
        memberId: entry.teamMemberId,
        memberName: entry.teamMemberName,
        roleTitle: entry.teamMemberRole || "Removed Member",
        isActive: false,
        totalActions: 0,
        confirmedCodCount: 0,
        paidConfirmedCount: 0,
        convertedToCodCount: 0,
        codReceivedCount: 0,
        paymentActionsCount: 0,
        cancelledCount: 0,
        totalValueVerified: 0,
      };
      statsMap.set(entry.teamMemberId, stat);
    }

    stat.totalActions += 1;
    if (entry.action === "ORDER_CONVERTED_TO_COD") {
      stat.convertedToCodCount += 1;
    } else if (entry.action === "ORDER_COD_RECEIVED_VERIFIED") {
      stat.codReceivedCount += 1;
      stat.totalValueVerified += entry.amount || 0;
    } else if (entry.action === "ORDER_CANCEL") {
      stat.cancelledCount += 1;
    } else if (entry.action === "ORDER_PAYMENT_UPDATE") {
      stat.paymentActionsCount += 1;
      if (rawNewState.paymentStatus === "PAID") {
        stat.totalValueVerified += entry.amount || 0;
      }
    } else if (entry.action === "ORDER_STATUS_UPDATE") {
      if (rawNewState.status === "CONFIRMED" && rawNewState.paymentStatus === "PAID") {
        stat.paidConfirmedCount += 1;
        stat.totalValueVerified += entry.amount || 0;
      } else if (rawNewState.status === "CONFIRMED") {
        stat.confirmedCodCount += 1;
      }
    }
  }

  const filteredLogs = params?.memberId
    ? logs.filter((l) => l.teamMemberId === params.memberId)
    : logs;

  return {
    members: members.map(toPublicTeamMember),
    stats: Array.from(statsMap.values()).sort((a, b) => b.totalActions - a.totalActions),
    logs: filteredLogs,
  };
}

/**
 * Fetches the action trail for a single order (displayed on /admin/orders/[id]).
 */
export async function getOrderTeamActionTrail(orderId: string): Promise<TeamActionLogEntry[]> {
  const rawLogs = await prisma.auditLog.findMany({
    where: {
      entityType: "Order",
      entityId: orderId,
    },
    orderBy: { createdAt: "desc" },
    take: 40,
    include: {
      user: { select: { name: true, email: true } },
    },
  });

  return rawLogs.map((log) => {
    const newState =
      log.newState && typeof log.newState === "object" && !Array.isArray(log.newState)
        ? (log.newState as Record<string, unknown>)
        : {};
    return {
      id: log.id,
      action: log.action,
      orderId: log.entityId,
      orderNumber: typeof newState.orderNumber === "string" ? newState.orderNumber : null,
      amount: typeof newState.amount === "number" ? newState.amount : null,
      teamMemberId:
        typeof newState.teamMemberId === "string" ? newState.teamMemberId : null,
      teamMemberName:
        typeof newState.teamMemberName === "string" && newState.teamMemberName.trim()
          ? newState.teamMemberName
          : log.user?.name || log.user?.email || "System",
      teamMemberRole:
        typeof newState.teamMemberRole === "string" ? newState.teamMemberRole : null,
      verifiedViaPin: newState.verifiedViaPin === true,
      note:
        typeof newState.reason === "string"
          ? newState.reason
          : typeof newState.note === "string"
          ? newState.note
          : typeof newState.status === "string"
          ? `Status: ${newState.status}${
              typeof newState.paymentStatus === "string"
                ? ` · Payment: ${newState.paymentStatus}`
                : ""
            }`
          : typeof newState.paymentStatus === "string"
          ? `Payment: ${newState.paymentStatus}`
          : null,
      ipAddress: log.ipAddress,
      createdAt: log.createdAt.toISOString(),
    };
  });
}
