"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ShieldCheck,
  Mail,
  Monitor,
  Smartphone,
  Trash2,
  Loader2,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Send,
  ShieldOff,
} from "lucide-react";
import type {
  PublicTrustedSuperAdminDevice,
  SuperAdminSecurityAuditEntry,
} from "@/lib/super-admin-security";

interface SuperAdminAccessManagerProps {
  initialDevices: PublicTrustedSuperAdminDevice[];
  initialAuditLogs: SuperAdminSecurityAuditEntry[];
  alertEmail: string;
}

function formatDateTimePkt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return `${new Intl.DateTimeFormat("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Karachi",
  }).format(date)} PKT`;
}

function isMobileLabel(label: string): boolean {
  return /iPhone|iPad|Android/i.test(label);
}

function getAuditBadge(action: string): {
  label: string;
  className: string;
  icon: React.ComponentType<{ className?: string }>;
} {
  switch (action) {
    case "SUPER_ADMIN_DEVICE_VERIFIED":
      return {
        label: "Device Verified",
        className:
          "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
        icon: CheckCircle2,
      };
    case "SUPER_ADMIN_DEVICE_REVOKED":
      return {
        label: "Access Removed",
        className:
          "bg-rose-500/12 text-rose-700 dark:text-rose-400 border-rose-500/25",
        icon: ShieldOff,
      };
    default:
      return {
        label: "OTP Code Sent",
        className:
          "bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/25",
        icon: Send,
      };
  }
}

export function SuperAdminAccessManager({
  initialDevices,
  initialAuditLogs,
  alertEmail,
}: SuperAdminAccessManagerProps) {
  const router = useRouter();
  const [devices, setDevices] =
    useState<PublicTrustedSuperAdminDevice[]>(initialDevices);
  const [auditLogs, setAuditLogs] =
    useState<SuperAdminSecurityAuditEntry[]>(initialAuditLogs);
  const [refreshing, setRefreshing] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/access-devices", { cache: "no-store" });
      const json = await res.json().catch(() => null);
      if (res.status === 403) {
        router.replace("/admin-verify");
        router.refresh();
        return;
      }
      if (!res.ok || !json?.success) {
        toast.error(json?.error?.message || "Failed to refresh access list.");
        return;
      }
      setDevices(json.data.devices || []);
      setAuditLogs(json.data.auditLogs || []);
      toast.success("Access list updated.");
    } catch {
      toast.error("Network error while refreshing.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleRemoveDevice = async (device: PublicTrustedSuperAdminDevice) => {
    setRemovingId(device.id);
    try {
      const res = await fetch(`/api/admin/access-devices/${device.id}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.success) {
        toast.error(json?.error?.message || "Failed to remove device access.");
        setRemovingId(null);
        return;
      }

      setConfirmId(null);
      toast.success(json.data?.message || "Device access removed.");

      if (json.data?.wasCurrentDevice) {
        router.replace("/admin-verify");
        router.refresh();
        return;
      }

      setDevices((prev) => prev.filter((d) => d.id !== device.id));
      await handleRefresh();
    } catch {
      toast.error("Network error while removing device access.");
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Approved Admin Devices
              </p>
              <p className="text-3xl font-bold text-neutral-900 dark:text-neutral-50 mt-1.5 tabular-nums">
                {devices.length}
              </p>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
                Active trusted browsers with Super Admin access
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-gold/12 border border-gold/25 flex items-center justify-center text-gold shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                OTP Alert Email
              </p>
              <p className="text-sm sm:text-base font-semibold text-neutral-900 dark:text-neutral-50 mt-2 truncate">
                {alertEmail}
              </p>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
                New devices send a 6-digit code here
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
              <Mail className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Re-Verification Rule
              </p>
              <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-50 mt-2">
                One-Time Until Removed
              </p>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
                Delete a row below to require a new email code
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500/12 border border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
              <Clock className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Info Banner */}
      <div className="rounded-2xl border border-gold/25 bg-gold/5 dark:bg-gold/[0.06] px-4 py-3.5 flex items-start gap-3 text-xs text-neutral-700 dark:text-neutral-300">
        <AlertTriangle className="w-4 h-4 text-gold shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Har approved device/browser sirf <strong>ek dafa</strong> code enter karta hai. Jab tak aap usay yahan se <strong>Remove / Delete</strong> nahi karte, woh bina code ke Super Admin portal khol sakta hai. Remove karte hi agli request par us browser ko dobara <strong>{alertEmail}</strong> se fresh 6-digit code lena hoga.
        </p>
      </div>

      {/* Approved Devices List */}
      <div className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-200/80 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
              Authorized Super Admin Users &amp; Devices
            </h2>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              Every browser that verified access with the owner email OTP.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-white/10 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-white/5 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>

        {devices.length === 0 ? (
          <div className="p-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
            No approved Super Admin devices found.
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50/80 dark:bg-white/[0.03] text-[10.5px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400 border-b border-neutral-200/70 dark:border-white/[0.06]">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Admin User</th>
                    <th className="px-4 py-3 font-semibold">Device &amp; Browser</th>
                    <th className="px-4 py-3 font-semibold">IP Address</th>
                    <th className="px-4 py-3 font-semibold">First Verified</th>
                    <th className="px-4 py-3 font-semibold">Last Active</th>
                    <th className="px-5 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200/60 dark:divide-white/[0.06]">
                  {devices.map((device) => {
                    const mobile = isMobileLabel(device.deviceLabel);
                    const isConfirming = confirmId === device.id;
                    const isRemoving = removingId === device.id;

                    return (
                      <tr
                        key={device.id}
                        className="hover:bg-neutral-50/60 dark:hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                              {device.userName || "Super Admin"}
                            </span>
                            {device.isCurrentDevice && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-wider bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
                                This Device
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                            {device.userEmail}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="inline-flex items-center gap-1.5 text-neutral-800 dark:text-neutral-200 font-medium">
                            {mobile ? (
                              <Smartphone className="w-3.5 h-3.5 text-gold shrink-0" />
                            ) : (
                              <Monitor className="w-3.5 h-3.5 text-gold shrink-0" />
                            )}
                            <span>{device.deviceLabel}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-[11px] text-neutral-600 dark:text-neutral-300">
                          {device.ipAddress}
                        </td>
                        <td className="px-4 py-3.5 text-neutral-600 dark:text-neutral-400 whitespace-nowrap">
                          {formatDateTimePkt(device.verifiedAt)}
                        </td>
                        <td className="px-4 py-3.5 text-neutral-700 dark:text-neutral-300 whitespace-nowrap font-medium">
                          {formatDateTimePkt(device.lastActiveAt)}
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          {isConfirming ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setConfirmId(null)}
                                disabled={isRemoving}
                                className="px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-white/10 text-[11px] font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/5 cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleRemoveDevice(device)}
                                disabled={isRemoving}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-semibold hover:bg-rose-700 cursor-pointer disabled:opacity-60"
                              >
                                {isRemoving ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3 h-3" />
                                )}
                                <span>
                                  {device.isCurrentDevice ? "Remove & Lock" : "Confirm Delete"}
                                </span>
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmId(device.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-500/25 bg-rose-50/70 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 text-[11px] font-semibold hover:bg-rose-100 dark:hover:bg-rose-500/20 transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-neutral-200/70 dark:divide-white/[0.06]">
              {devices.map((device) => {
                const mobile = isMobileLabel(device.deviceLabel);
                const isConfirming = confirmId === device.id;
                const isRemoving = removingId === device.id;

                return (
                  <div key={device.id} className="p-4 space-y-2.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                            {device.userName || "Super Admin"}
                          </span>
                          {device.isCurrentDevice && (
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
                              This Device
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                          {device.userEmail}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] text-neutral-600 dark:text-neutral-300">
                      <div className="inline-flex items-center gap-1.5">
                        {mobile ? (
                          <Smartphone className="w-3.5 h-3.5 text-gold shrink-0" />
                        ) : (
                          <Monitor className="w-3.5 h-3.5 text-gold shrink-0" />
                        )}
                        <span className="truncate">{device.deviceLabel}</span>
                      </div>
                      <div className="font-mono text-right">{device.ipAddress}</div>
                      <div>Verified: {formatDateTimePkt(device.verifiedAt)}</div>
                      <div className="text-right">
                        Active: {formatDateTimePkt(device.lastActiveAt)}
                      </div>
                    </div>

                    <div className="pt-1 flex justify-end gap-2">
                      {isConfirming ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setConfirmId(null)}
                            disabled={isRemoving}
                            className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-white/10 text-[11px] font-medium"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRemoveDevice(device)}
                            disabled={isRemoving}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-semibold disabled:opacity-60"
                          >
                            {isRemoving ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Trash2 className="w-3 h-3" />
                            )}
                            <span>
                              {device.isCurrentDevice ? "Remove & Lock" : "Confirm Delete"}
                            </span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmId(device.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-500/25 bg-rose-50/70 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 text-[11px] font-semibold"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove Access</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Recent Security Events */}
      <div className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-200/80 dark:border-white/[0.08]">
          <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
            Recent Portal Security Activity
          </h2>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
            Latest OTP requests, device approvals, and revoked sessions.
          </p>
        </div>

        {auditLogs.length === 0 ? (
          <div className="p-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
            No security events recorded yet.
          </div>
        ) : (
          <ul className="divide-y divide-neutral-200/60 dark:divide-white/[0.06]">
            {auditLogs.map((log) => {
              const badge = getAuditBadge(log.action);
              const BadgeIcon = badge.icon;
              const who =
                log.targetName ||
                log.actorName ||
                log.targetEmail ||
                log.actorEmail ||
                "Super Admin";
              const email = log.targetEmail || log.actorEmail || "";

              return (
                <li
                  key={log.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${badge.className}`}
                      >
                        <BadgeIcon className="w-3 h-3" />
                        {badge.label}
                      </span>
                      <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                        {who}
                      </span>
                      {email && email !== who && (
                        <span className="text-neutral-500 dark:text-neutral-400 text-[11px]">
                          ({email})
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      {log.deviceLabel || "Unknown Device"} &middot; IP:{" "}
                      <span className="font-mono">{log.ipAddress || "Unknown"}</span>
                    </p>
                  </div>
                  <span className="text-[11px] text-neutral-500 dark:text-neutral-400 whitespace-nowrap shrink-0">
                    {formatDateTimePkt(log.createdAt)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
