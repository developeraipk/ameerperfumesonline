"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { toast } from "sonner";
import {
  ShieldCheck,
  Mail,
  Loader2,
  AlertCircle,
  RefreshCw,
  LogOut,
  Monitor,
  Smartphone,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";

interface SuperAdminVerifyGateProps {
  adminName: string | null;
  adminEmail: string;
  alertEmailMasked: string;
  deviceLabel: string;
  ipAddress: string;
  initialCooldownSeconds: number;
  initialHasActiveOtp: boolean;
}

export function SuperAdminVerifyGate({
  adminName,
  adminEmail,
  alertEmailMasked,
  deviceLabel,
  ipAddress,
  initialCooldownSeconds,
  initialHasActiveOtp,
}: SuperAdminVerifyGateProps) {
  const router = useRouter();
  const shouldAutoSend = !initialHasActiveOtp && initialCooldownSeconds === 0;
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [sending, setSending] = useState(shouldAutoSend);
  const [verifying, setVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(initialCooldownSeconds);
  const [codeSent, setCodeSent] = useState(initialHasActiveOtp || initialCooldownSeconds > 0);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(
    shouldAutoSend
      ? `Sending a 6-digit verification code to ${alertEmailMasked}...`
      : initialHasActiveOtp
      ? `A verification code is active for ${alertEmailMasked}. Enter it below to unlock this device.`
      : null
  );
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const autoSendTriggeredRef = useRef(false);

  const isMobileDevice = /iPhone|iPad|Android/i.test(deviceLabel);

  const sendCode = useCallback(
    async (isAuto = false) => {
      if (sending) return;
      setSending(true);
      setError(null);
      if (!isAuto) {
        setInfoMessage(null);
      }

      try {
        const res = await fetch("/api/auth/super-admin-otp/send", {
          method: "POST",
          cache: "no-store",
        });
        const json = await res.json().catch(() => null);

        if (!res.ok || !json?.success) {
          const retryAfter = Number(json?.error?.details?.retryAfterSeconds);
          if (res.status === 429 && Number.isFinite(retryAfter) && retryAfter > 0) {
            setCooldown(Math.ceil(retryAfter));
            setCodeSent(true);
            setInfoMessage(
              `A verification code was recently sent to ${alertEmailMasked}. Enter that code below.`
            );
            return;
          }

          const message =
            json?.error?.message ||
            "Could not send the verification code. Please check SMTP email settings.";
          setError(message);
          if (!isAuto) {
            toast.error(message);
          }
          return;
        }

        if (json.data?.alreadyVerified) {
          toast.success("This device is already verified.");
          router.replace("/admin");
          router.refresh();
          return;
        }

        setCodeSent(true);
        setCooldown(Number(json.data?.cooldownSeconds) || 60);
        setInfoMessage(
          json.data?.message ||
            `A 6-digit verification code has been sent to ${alertEmailMasked}. Check Inbox and Spam.`
        );
        if (json.data?.devOtp) {
          setDevOtpHint(String(json.data.devOtp));
        } else {
          setDevOtpHint(null);
        }
        toast.success("Verification code sent to owner email.");
        setTimeout(() => {
          inputRefs.current[0]?.focus();
        }, 50);
      } catch {
        const msg = "Network error while sending the verification code.";
        setError(msg);
        if (!isAuto) toast.error(msg);
      } finally {
        setSending(false);
      }
    },
    [alertEmailMasked, router, sending]
  );

  // Automatically send a code the first time an unverified device opens /admin -> /admin-verify
  useEffect(() => {
    if (!shouldAutoSend || autoSendTriggeredRef.current) return;
    autoSendTriggeredRef.current = true;

    fetch("/api/auth/super-admin-otp/send", {
      method: "POST",
      cache: "no-store",
    })
      .then(async (res) => {
        const json = await res.json().catch(() => null);

        if (!res.ok || !json?.success) {
          const retryAfter = Number(json?.error?.details?.retryAfterSeconds);
          if (res.status === 429 && Number.isFinite(retryAfter) && retryAfter > 0) {
            setCooldown(Math.ceil(retryAfter));
            setCodeSent(true);
            setInfoMessage(
              `A verification code was recently sent to ${alertEmailMasked}. Enter that code below.`
            );
            return;
          }

          setInfoMessage(null);
          setError(
            json?.error?.message ||
              "Could not send the verification code. Please check SMTP email settings."
          );
          return;
        }

        if (json.data?.alreadyVerified) {
          toast.success("This device is already verified.");
          router.replace("/admin");
          router.refresh();
          return;
        }

        setCodeSent(true);
        setCooldown(Number(json.data?.cooldownSeconds) || 60);
        setInfoMessage(
          json.data?.message ||
            `A 6-digit verification code has been sent to ${alertEmailMasked}. Check Inbox and Spam.`
        );
        setDevOtpHint(json.data?.devOtp ? String(json.data.devOtp) : null);
        toast.success("Verification code sent to owner email.");
        setTimeout(() => {
          inputRefs.current[0]?.focus();
        }, 50);
      })
      .catch(() => {
        setInfoMessage(null);
        setError("Network error while sending the verification code.");
      })
      .finally(() => {
        setSending(false);
      });
  }, [alertEmailMasked, router, shouldAutoSend]);

  // Countdown timer for Resend button
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleDigitChange = (index: number, rawValue: string) => {
    const cleaned = rawValue.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, 6).split("");
      const next = ["", "", "", "", "", ""];
      pasted.forEach((char, idx) => {
        next[idx] = char;
      });
      setDigits(next);
      setError(null);
      const focusIdx = Math.min(pasted.length, 5);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);
    setError(null);
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pastedText = e.clipboardData.getData("text").replace(/\D/g, "");
    if (!pastedText) return;
    e.preventDefault();
    const chars = pastedText.slice(0, 6).split("");
    const next = ["", "", "", "", "", ""];
    chars.forEach((char, idx) => {
      next[idx] = char;
    });
    setDigits(next);
    setError(null);
    inputRefs.current[Math.min(chars.length, 5)]?.focus();
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = digits.join("");
    if (code.length !== 6) {
      setError("Please enter all 6 digits of the verification code.");
      return;
    }

    if (verifying) return;
    setVerifying(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/super-admin-otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.success) {
        const msg =
          json?.error?.message || "Invalid verification code. Please try again.";
        setError(msg);
        toast.error(msg);
        if (json?.error?.code === "TOO_MANY_ATTEMPTS" || json?.error?.code === "OTP_EXPIRED") {
          setDigits(["", "", "", "", "", ""]);
        }
        setVerifying(false);
        return;
      }

      toast.success("Device verified! Opening Super Admin portal...");
      router.replace(json.data?.redirectTo || "/admin");
      router.refresh();
    } catch {
      const msg = "Network error while verifying the code. Please try again.";
      setError(msg);
      toast.error(msg);
      setVerifying(false);
    }
  };

  const codeComplete = digits.every((d) => d.length === 1);

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-radial from-amber-50/50 via-background to-background dark:from-gold/5 dark:via-background dark:to-background px-4 py-8 sm:py-14 font-sans text-foreground overflow-hidden">
      <div className="pointer-events-none absolute -top-40 -left-40 w-96 h-96 rounded-full bg-gold/15 dark:bg-gold/10 blur-3xl opacity-60" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-amber-500/10 dark:bg-gold/5 blur-3xl opacity-60" />

      <div className="w-full max-w-md sm:max-w-[490px] mb-4 flex items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface/80 dark:bg-white/5 border border-border/80 dark:border-white/10 text-xs font-medium text-muted-foreground hover:text-foreground hover:border-gold/50 backdrop-blur-md transition-all shadow-2xs group"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5 text-gold" />
          <span>Return to Store</span>
        </Link>

        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface/80 dark:bg-white/5 border border-border/80 dark:border-white/10 text-xs font-medium text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-300 dark:hover:border-rose-500/30 transition-all cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      <div className="w-full max-w-md sm:max-w-[490px] rounded-3xl border border-border/80 dark:border-white/10 bg-surface/90 dark:bg-surface/80 backdrop-blur-xl p-6 sm:p-9 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-gold to-transparent opacity-90" />

        <div className="text-center">
          <div className="flex justify-center mb-3">
            <Image
              src="/images/logo.png"
              alt="Ameer Perfumes Official Logo"
              width={150}
              height={84}
              priority
              className="h-11 w-auto object-contain"
            />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/15 border border-gold/30 text-gold-dark dark:text-gold text-[10px] uppercase font-bold tracking-[0.2em] mb-2.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Super Admin Security Gate</span>
          </div>

          <h1 className="font-cinzel text-2xl font-medium tracking-tight text-foreground">
            Verify This Device
          </h1>
          <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
            For security, a one-time 6-digit verification code is sent to{" "}
            <strong className="text-foreground">{alertEmailMasked}</strong>.
            Once verified, this browser stays trusted until removed from Admin Access.
          </p>
        </div>

        {/* Device Metadata Summary */}
        <div className="mt-5 rounded-2xl border border-border/70 dark:border-white/10 bg-surface-warm/40 dark:bg-white/[0.03] p-3.5 text-xs space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Account</span>
            <span className="font-medium text-foreground truncate max-w-[240px]">
              {adminName ? `${adminName} (${adminEmail})` : adminEmail}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Device</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
              {isMobileDevice ? (
                <Smartphone className="w-3.5 h-3.5 text-gold" />
              ) : (
                <Monitor className="w-3.5 h-3.5 text-gold" />
              )}
              {deviceLabel}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">IP Address</span>
            <span className="font-mono text-[11px] text-foreground">{ipAddress}</span>
          </div>
        </div>

        {/* Status / Error Banners */}
        {infoMessage && !error && (
          <div className="mt-4 p-3 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-2.5">
            {sending ? (
              <Loader2 className="w-4 h-4 shrink-0 mt-0.5 animate-spin text-emerald-600" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
            )}
            <span className="leading-snug">{infoMessage}</span>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-700 dark:text-rose-400 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
            <span className="leading-snug">{error}</span>
          </div>
        )}

        {devOtpHint && (
          <div className="mt-3 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300/70 dark:border-amber-700/50 text-[11px] text-amber-800 dark:text-amber-300 text-center">
            Dev simulation OTP: <strong className="font-mono tracking-widest">{devOtpHint}</strong>
          </div>
        )}

        {/* OTP Form */}
        <form onSubmit={handleVerify} className="mt-6 space-y-5">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground text-center mb-3">
              Enter 6-Digit Verification Code
            </label>
            <div className="flex items-center justify-center gap-2 sm:gap-2.5">
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  maxLength={6}
                  value={digit}
                  onChange={(e) => handleDigitChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={handlePaste}
                  aria-label={`Verification digit ${index + 1}`}
                  className="w-11 h-13 sm:w-12 sm:h-14 text-center text-xl font-bold font-mono rounded-2xl border border-border/80 dark:border-white/15 bg-surface-warm/40 dark:bg-white/5 text-foreground focus:outline-none focus:border-gold focus:ring-2 focus:ring-gold/30 transition"
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={verifying || !codeComplete}
            className="w-full h-12 rounded-full bg-charcoal dark:bg-gold text-white dark:text-charcoal hover:bg-gold dark:hover:bg-gold-light hover:text-charcoal font-semibold text-xs uppercase tracking-[0.18em] flex items-center justify-center gap-2 transition-all duration-300 shadow-md disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {verifying ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Verifying Device...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Verify &amp; Enter Portal</span>
              </>
            )}
          </button>
        </form>

        {/* Send / Resend Action */}
        <div className="mt-5 pt-4 border-t border-border/60 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-gold" />
            <span>{codeSent ? "Didn't receive it? Check Spam." : "Ready to send code"}</span>
          </span>
          <button
            type="button"
            disabled={sending || cooldown > 0}
            onClick={() => void sendCode(false)}
            className="inline-flex items-center gap-1.5 font-semibold text-gold-dark dark:text-gold hover:underline disabled:opacity-50 disabled:no-underline disabled:cursor-not-allowed cursor-pointer"
          >
            {sending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>
              {sending
                ? "Sending..."
                : cooldown > 0
                ? `Resend in ${cooldown}s`
                : codeSent
                ? "Resend Code"
                : "Send Code"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
