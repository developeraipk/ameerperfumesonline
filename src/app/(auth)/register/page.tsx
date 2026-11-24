"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import {
  Eye,
  EyeOff,
  ArrowLeft,
  Loader2,
  Check,
  AlertCircle,
  Mail,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();

  // Registration step: "form" or "otp"
  const [step, setStep] = useState<"form" | "otp">("form");

  // Form Fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // OTP Fields: 6 individual digits
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isResendingOtp, setIsResendingOtp] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);

  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Submission & Validation States
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  // Field touched tracking for real-time validation
  const [touched, setTouched] = useState({
    name: false,
    email: false,
    phone: false,
    password: false,
    confirmPassword: false,
  });

  // Password rules validation
  const hasMinLength = password.length >= 8;
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const isPasswordValid = hasMinLength && hasLetter && hasNumber;
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

  // Real-time field errors
  const nameError =
    touched.name && !name.trim()
      ? "Full name is required."
      : touched.name && name.trim().length < 2
      ? "Name must be at least 2 characters long."
      : null;

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const emailError =
    touched.email && !email.trim()
      ? "Email address is required."
      : touched.email && !isEmailValid
      ? "Please enter a valid email address (e.g. name@example.com)."
      : null;

  const isPhoneValid = !phone.trim() || /^(\+92|0)?3[0-9]{9}$/.test(phone.trim());
  const phoneError =
    touched.phone && phone.trim() && !isPhoneValid
      ? "Enter a valid 11-digit Pakistani mobile number (e.g. 03001234567)."
      : null;

  const confirmPasswordError =
    touched.confirmPassword && !confirmPassword
      ? "Please confirm your password."
      : touched.confirmPassword && confirmPassword && !passwordsMatch
      ? "Passwords do not match."
      : null;

  // Cooldown countdown timer for Resend Code
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Step 1: Submit Registration details & send OTP
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({
      name: true,
      email: true,
      phone: true,
      password: true,
      confirmPassword: true,
    });
    setServerError(null);

    if (name.trim().length < 2) {
      toast.error("Please enter your full name.");
      return;
    }
    if (!isEmailValid) {
      toast.error("Please enter a valid email address.");
      return;
    }
    if (phone.trim() && !isPhoneValid) {
      toast.error("Please enter a valid Pakistani mobile number.");
      return;
    }
    if (!isPasswordValid) {
      toast.error("Please ensure your password meets all requirements.");
      return;
    }
    if (!passwordsMatch) {
      toast.error("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim() || undefined,
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        const errorMsg = data.error?.message || "Failed to create account.";
        setServerError(errorMsg);
        toast.error(errorMsg);
        setLoading(false);
        return;
      }

      // Switch to Step 2: 6-Digit OTP Verification Screen
      setStep("otp");
      setResendCooldown(60);
      setDevOtpHint(data.data?.devOtp || null);
      toast.success("Verification code sent!", {
        description: `Please enter the 6-digit code sent from noreply@ameerperfumespk.com to ${email.trim()}.`,
      });
      setLoading(false);

      // Focus first OTP input slot
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 150);
    } catch {
      setServerError("A network error occurred. Please try again.");
      toast.error("Network error. Please try again.");
      setLoading(false);
    }
  };

  // Step 2: Verify OTP
  const handleVerifyOtp = useCallback(
    async (codeToVerify?: string) => {
      const code = codeToVerify || otpDigits.join("");
      if (code.length !== 6 || !/^\d{6}$/.test(code)) {
        toast.error("Please enter all 6 digits of your verification code.");
        return;
      }

      setIsVerifyingOtp(true);
      setServerError(null);

      try {
        const res = await fetch("/api/auth/verify-otp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            code,
          }),
        });

        const data = await res.json();

        if (!res.ok) {
          const errorMsg = data.error?.message || "Invalid verification code.";
          setServerError(errorMsg);
          toast.error(errorMsg);
          setIsVerifyingOtp(false);
          return;
        }

        toast.success("Account verified successfully!", {
          description: "Signing you into your Ameer Perfumes account...",
        });

        // Automatically sign in the user
        const signInResult = await signIn("credentials", {
          email: email.trim().toLowerCase(),
          password,
          redirect: false,
        });

        if (signInResult?.ok) {
          router.push("/account");
        } else {
          router.push("/login?verified=true");
        }
      } catch {
        setServerError("Network error during verification. Please try again.");
        toast.error("Network error. Please try again.");
        setIsVerifyingOtp(false);
      }
    },
    [email, otpDigits, password, router]
  );

  // OTP Digit Input Handlers (Auto-Advance, Backspace, Paste)
  const handleOtpChange = (index: number, value: string) => {
    // Only accept numeric digits
    const cleaned = value.replace(/\D/g, "");

    // Handle multi-character paste (e.g. pasting "123456")
    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, 6).split("");
      const nextDigits = [...otpDigits];
      pasted.forEach((char, i) => {
        if (i < 6) nextDigits[i] = char;
      });
      setOtpDigits(nextDigits);
      const nextFocus = Math.min(pasted.length, 5);
      otpInputRefs.current[nextFocus]?.focus();

      if (nextDigits.every((d) => d !== "")) {
        handleVerifyOtp(nextDigits.join(""));
      }
      return;
    }

    const nextDigits = [...otpDigits];
    nextDigits[index] = cleaned;
    setOtpDigits(nextDigits);

    // Auto-advance to next slot
    if (cleaned && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all 6 digits are populated
    if (cleaned && index === 5 && nextDigits.every((d) => d !== "")) {
      handleVerifyOtp(nextDigits.join(""));
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").replace(/\D/g, "");
    if (pastedData) {
      const pasted = pastedData.slice(0, 6).split("");
      const nextDigits = [...otpDigits];
      pasted.forEach((char, i) => {
        if (i < 6) nextDigits[i] = char;
      });
      setOtpDigits(nextDigits);
      const nextFocus = Math.min(pasted.length, 5);
      otpInputRefs.current[nextFocus]?.focus();

      if (nextDigits.every((d) => d !== "")) {
        handleVerifyOtp(nextDigits.join(""));
      }
    }
  };

  // Step 2: Resend Code
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || isResendingOtp) return;
    setIsResendingOtp(true);
    setServerError(null);

    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      const data = await res.json();

      if (!res.ok) {
        const errorMsg = data.error?.message || "Failed to resend code.";
        setServerError(errorMsg);
        toast.error(errorMsg);
        setIsResendingOtp(false);
        return;
      }

      setResendCooldown(60);
      setOtpDigits(["", "", "", "", "", ""]);
      setDevOtpHint(data.data?.devOtp || null);
      toast.success("New 6-digit verification code sent!", {
        description: `Check your inbox at ${email.trim()}.`,
      });
      otpInputRefs.current[0]?.focus();
    } catch {
      toast.error("Failed to resend verification code. Please try again.");
    } finally {
      setIsResendingOtp(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12 font-sans text-neutral-900 dark:text-neutral-100">
      {/* Back to Home / Back to Form */}
      <div className="w-full max-w-sm mb-4">
        {step === "otp" ? (
          <button
            type="button"
            onClick={() => {
              setStep("form");
              setServerError(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 transition cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Edit registration details</span>
          </button>
        ) : (
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Return to shop</span>
          </Link>
        )}
      </div>

      {/* Main Card */}
      <div className="w-full max-w-sm rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 shadow-xs">
        {/* Header */}
        <div className="text-center">
          <Link href="/" className="inline-block group mb-3">
            <Image
              src="/images/logo.png"
              alt="Ameer Perfumes Official Logo"
              width={160}
              height={90}
              priority
              className="h-12 w-auto mx-auto object-contain transition-transform group-hover:scale-105"
            />
          </Link>

          {step === "otp" ? (
            <>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/15 text-gold-dark dark:text-gold text-[10px] uppercase font-bold tracking-widest border border-gold/30 mb-2">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Security Verification</span>
              </div>
              <h1 className="text-xl font-normal tracking-tight text-neutral-900 dark:text-neutral-100 font-serif">
                Verify Your Email
              </h1>
              <p className="mt-1 text-xs text-neutral-500 leading-relaxed">
                We sent a 6-digit code from{" "}
                <strong className="text-neutral-800 dark:text-neutral-200">
                  noreply@ameerperfumespk.com
                </strong>{" "}
                to:
              </p>
              <p className="text-xs font-semibold text-gold-dark dark:text-gold mt-0.5 truncate">
                {email}
              </p>
            </>
          ) : (
            <>
              <h1 className="text-xl font-normal tracking-tight text-neutral-900 dark:text-neutral-100">
                Create account
              </h1>
              <p className="mt-1 text-xs text-neutral-500">
                Sign up for order tracking and exclusive updates.
              </p>
            </>
          )}
        </div>

        {/* Server Error Alert */}
        {serverError && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-xs text-red-700 dark:text-red-400 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
            <span className="leading-snug">{serverError}</span>
          </div>
        )}

        {/* ======================================================== */}
        {/* STEP 2: 6-DIGIT OTP VERIFICATION SCREEN                 */}
        {/* ======================================================== */}
        {step === "otp" ? (
          <div className="mt-6 space-y-5">
            {/* Simulation Dev Helper (if running locally without live SMTP credentials) */}
            {devOtpHint && (
              <div className="p-2.5 rounded-xl bg-gold/10 border border-gold/30 text-[11px] text-neutral-700 dark:text-neutral-300 text-center">
                <span>Dev Hint (Simulated OTP): </span>
                <strong className="font-mono text-gold-dark dark:text-gold text-xs">
                  {devOtpHint}
                </strong>
              </div>
            )}

            {/* 6 Split Digit Inputs */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 text-center mb-3">
                Enter 6-Digit Code
              </label>
              <div className="flex items-center justify-between gap-1.5 sm:gap-2">
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      otpInputRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    onPaste={idx === 0 ? handleOtpPaste : undefined}
                    disabled={isVerifyingOtp}
                    className={`w-11 h-13 sm:w-12 sm:h-14 text-center font-mono text-xl sm:text-2xl font-bold rounded-xl border bg-neutral-50/50 dark:bg-neutral-800/40 text-neutral-900 dark:text-white transition-all duration-200 focus:outline-none ${
                      digit
                        ? "border-gold ring-1 ring-gold/40 bg-gold/5 text-gold-dark dark:text-gold"
                        : "border-neutral-300 dark:border-neutral-700 focus:border-neutral-900 dark:focus:border-white"
                    }`}
                  />
                ))}
              </div>
              <p className="text-[11px] text-neutral-400 text-center mt-2">
                Code expires in 10 minutes. Check your inbox &amp; spam folder.
              </p>
            </div>

            {/* Verify Button */}
            <button
              type="button"
              onClick={() => handleVerifyOtp()}
              disabled={isVerifyingOtp || otpDigits.some((d) => d === "")}
              className="w-full h-12 bg-neutral-900 hover:bg-black text-white dark:bg-white dark:text-black dark:hover:bg-neutral-100 text-sm font-semibold rounded-full flex items-center justify-center gap-2 transition cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed active:scale-98"
            >
              {isVerifyingOtp ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verifying Code...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Verify &amp; Activate Account</span>
                </>
              )}
            </button>

            {/* Resend Cooldown Button */}
            <div className="text-center pt-2 border-t border-neutral-100 dark:border-neutral-800">
              <p className="text-xs text-neutral-500">
                Didn&apos;t receive the email?{" "}
                {resendCooldown > 0 ? (
                  <span className="font-semibold text-neutral-400">
                    Resend in {resendCooldown}s
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={isResendingOtp}
                    className="font-semibold text-gold hover:text-gold-dark dark:hover:text-gold-light inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    {isResendingOtp && <Loader2 className="w-3 h-3 animate-spin" />}
                    <span>Resend Code</span>
                  </button>
                )}
              </p>
            </div>
          </div>
        ) : (
          /* ======================================================== */
          /* STEP 1: INITIAL REGISTRATION FORM                       */
          /* ======================================================== */
          <form onSubmit={handleSubmitForm} noValidate className="mt-6 space-y-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Full name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (serverError) setServerError(null);
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
                placeholder="Muhammad Hassan"
                className={`w-full h-11 px-3.5 text-sm bg-white dark:bg-neutral-900 border rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none transition ${
                  nameError
                    ? "border-red-500 focus:ring-1 focus:ring-red-500"
                    : "border-neutral-300 dark:border-neutral-700 focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900"
                }`}
              />
              {nameError && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{nameError}</span>
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Email address *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (serverError) setServerError(null);
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                placeholder="mhassan@email.com"
                className={`w-full h-11 px-3.5 text-sm bg-white dark:bg-neutral-900 border rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none transition ${
                  emailError
                    ? "border-red-500 focus:ring-1 focus:ring-red-500"
                    : "border-neutral-300 dark:border-neutral-700 focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900"
                }`}
              />
              {emailError && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{emailError}</span>
                </p>
              )}
            </div>

            {/* Pakistani Mobile */}
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Pakistani mobile number <span className="text-neutral-400">(optional)</span>
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (serverError) setServerError(null);
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, phone: true }))}
                placeholder="03001234567"
                className={`w-full h-11 px-3.5 text-sm bg-white dark:bg-neutral-900 border rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none transition ${
                  phoneError
                    ? "border-red-500 focus:ring-1 focus:ring-red-500"
                    : "border-neutral-300 dark:border-neutral-700 focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900"
                }`}
              />
              {phoneError && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{phoneError}</span>
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Password *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (serverError) setServerError(null);
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                  placeholder="Min. 8 characters"
                  className="w-full h-11 px-3.5 pr-10 text-sm bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {/* Password Requirements Checklist */}
              {password.length > 0 && (
                <div className="mt-2.5 p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/80 dark:border-neutral-700/80 space-y-1 text-xs">
                  <p className="font-medium text-neutral-500 dark:text-neutral-400 mb-1 text-[11px] uppercase tracking-wider">
                    Password requirements:
                  </p>
                  <div
                    className={`flex items-center gap-1.5 transition-colors ${
                      hasMinLength
                        ? "text-emerald-600 dark:text-emerald-400 font-medium"
                        : "text-neutral-400"
                    }`}
                  >
                    <Check
                      className={`h-3.5 w-3.5 ${
                        hasMinLength ? "text-emerald-600 dark:text-emerald-400" : "text-neutral-300"
                      }`}
                    />
                    <span>At least 8 characters</span>
                  </div>
                  <div
                    className={`flex items-center gap-1.5 transition-colors ${
                      hasLetter
                        ? "text-emerald-600 dark:text-emerald-400 font-medium"
                        : "text-neutral-400"
                    }`}
                  >
                    <Check
                      className={`h-3.5 w-3.5 ${
                        hasLetter ? "text-emerald-600 dark:text-emerald-400" : "text-neutral-300"
                      }`}
                    />
                    <span>At least one letter (a-z, A-Z)</span>
                  </div>
                  <div
                    className={`flex items-center gap-1.5 transition-colors ${
                      hasNumber
                        ? "text-emerald-600 dark:text-emerald-400 font-medium"
                        : "text-neutral-400"
                    }`}
                  >
                    <Check
                      className={`h-3.5 w-3.5 ${
                        hasNumber ? "text-emerald-600 dark:text-emerald-400" : "text-neutral-300"
                      }`}
                    />
                    <span>At least one number (0-9)</span>
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Confirm password *
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (serverError) setServerError(null);
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, confirmPassword: true }))}
                  placeholder="Re-enter your password"
                  className={`w-full h-11 px-3.5 pr-10 text-sm bg-white dark:bg-neutral-900 border rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none transition ${
                    confirmPasswordError
                      ? "border-red-500 focus:ring-1 focus:ring-red-500"
                      : "border-neutral-300 dark:border-neutral-700 focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition"
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {confirmPasswordError && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{confirmPasswordError}</span>
                </p>
              )}
            </div>

            {/* Verification Notice */}
            <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-700/60 flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-gold shrink-0 mt-0.5" />
              <p className="text-[11px] text-neutral-500 leading-snug">
                A secure 6-digit verification code will be sent to your email from{" "}
                <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                  noreply@ameerperfumespk.com
                </span>{" "}
                to activate your account.
              </p>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || !isPasswordValid || !passwordsMatch || !name.trim() || !isEmailValid}
              className="w-full h-12 bg-neutral-900 hover:bg-black text-white dark:bg-white dark:text-black dark:hover:bg-neutral-100 text-sm font-semibold rounded-full flex items-center justify-center gap-2 transition cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed active:scale-98"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Creating Account &amp; Sending Code...</span>
                </>
              ) : (
                <span>Create Account</span>
              )}
            </button>
          </form>
        )}

        {/* Footer Link */}
        <div className="mt-6 text-center text-xs text-neutral-500">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-neutral-900 dark:text-neutral-100 underline underline-offset-4 hover:text-gold transition"
          >
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
