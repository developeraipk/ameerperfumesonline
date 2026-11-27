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
  Clock,
  RefreshCw,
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

  // Password rules validation & criteria matching image spec
  const hasMinLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  const criteriaCount = [hasMinLength, hasUpper, hasLower, hasNumber, hasSpecial].filter(Boolean).length;

  let strengthLabel = "";
  if (password.length > 0) {
    if (criteriaCount <= 2 || !hasMinLength) strengthLabel = "Weak";
    else if (criteriaCount === 3) strengthLabel = "Fair";
    else if (criteriaCount === 4) strengthLabel = "Good";
    else strengthLabel = "Strong";
  }

  const isPasswordValid = hasMinLength && (hasUpper || hasLower) && hasNumber;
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
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-radial from-amber-50/50 via-background to-background dark:from-gold/5 dark:via-background dark:to-background px-4 py-4 sm:py-6 font-sans text-foreground overflow-x-hidden selection:bg-gold/20 selection:text-gold-dark">
      {/* Decorative Luxury Ambient Lights */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-96 h-96 rounded-full bg-gold/15 dark:bg-gold/10 blur-3xl opacity-60" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-amber-500/10 dark:bg-gold/5 blur-3xl opacity-60" />

      {/* Top Back Navigation Pill */}
      <div className="w-full max-w-md sm:max-w-[460px] mb-2.5 flex items-center justify-between">
        {step === "otp" ? (
          <button
            type="button"
            onClick={() => {
              setStep("form");
              setServerError(null);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/80 dark:bg-white/5 border border-border/80 dark:border-white/10 text-xs font-medium text-muted-foreground hover:text-foreground hover:border-gold/50 backdrop-blur-md transition-all shadow-2xs group cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5 text-gold" />
            <span>Edit registration details</span>
          </button>
        ) : (
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 dark:bg-white/5 border border-border/80 dark:border-white/10 text-xs font-medium text-muted-foreground hover:text-foreground hover:border-gold/50 backdrop-blur-md transition-all shadow-2xs group"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5 text-gold" />
            <span>Return to Shop</span>
          </Link>
        )}

        <span className="text-[11px] font-mono tracking-wider text-muted-foreground uppercase">
          {step === "otp" ? "Step 2 of 2" : "Step 1 of 2"}
        </span>
      </div>

      {/* Main Elevated Luxury Card */}
      <div className="w-full max-w-md sm:max-w-[460px] rounded-3xl border border-black/5 dark:border-white/10 bg-white/95 dark:bg-neutral-950/80 backdrop-blur-xl p-5 sm:p-7 shadow-2xl relative overflow-hidden text-foreground">
        {/* Subtle Top Gold Filament */}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-gold to-transparent opacity-90" />

        {/* Header */}
        <div className="text-center">
          <div className="flex justify-center mb-1.5">
            <Link href="/" className="group inline-flex items-center justify-center">
              <Image
                src="/images/logo.png"
                alt="Ameer Perfumes Official Logo"
                width={140}
                height={75}
                priority
                className="h-9 sm:h-10 w-auto object-contain transition-transform group-hover:scale-105"
              />
            </Link>
          </div>

          {step === "otp" ? (
            <>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/15 border border-gold/30 text-gold-dark dark:text-gold text-[10px] uppercase font-bold tracking-[0.2em] mb-2 shadow-2xs">
                <ShieldCheck className="w-3.5 h-3.5 text-gold" />
                <span>Security Verification</span>
              </div>
              <h1 className="font-cinzel text-2xl sm:text-[26px] font-medium tracking-tight text-foreground">
                Verify Your Email
              </h1>

              {/* Destination Email Info Card */}
              <div className="mt-3 p-3 rounded-2xl bg-neutral-50 dark:bg-white/5 border border-border/70 dark:border-white/10 flex items-center justify-between gap-3 text-left shadow-2xs">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-gold/15 border border-gold/30 flex items-center justify-center shrink-0 text-gold">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                      6-digit code dispatched to
                    </p>
                    <p className="text-xs sm:text-sm font-semibold text-foreground truncate">
                      {email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStep("form");
                    setServerError(null);
                  }}
                  className="px-2.5 py-1 rounded-full text-xs font-semibold text-gold-dark dark:text-gold hover:bg-gold/10 transition-colors shrink-0 cursor-pointer"
                >
                  Change
                </button>
              </div>
            </>
          ) : (
            <>
              <h1 className="font-cinzel text-xl sm:text-2xl font-medium tracking-tight text-foreground">
                Create Account
              </h1>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Join Ameer Perfumes for seamless access &amp; private orders
              </p>
            </>
          )}
        </div>

        {/* Server Error Alert */}
        {serverError && (
          <div className="mt-3.5 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-700 dark:text-rose-400 flex items-start gap-2.5 shadow-2xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
            <span className="leading-snug">{serverError}</span>
          </div>
        )}

        {/* ======================================================== */}
        {/* STEP 2: 6-DIGIT OTP VERIFICATION SCREEN                 */}
        {/* ======================================================== */}
        {step === "otp" ? (
          <div className="mt-5 space-y-4">
            {/* 6 Split Digit Inputs */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground text-center mb-3">
                Enter 6-Digit Verification Code
              </label>
              <div className="flex items-center justify-between gap-1.5 sm:gap-2.5">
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
                    className={`w-11 h-14 sm:w-13 sm:h-16 text-center font-cinzel text-xl sm:text-2xl font-bold rounded-2xl border transition-all duration-300 focus:outline-none ${
                      digit
                        ? "border-gold ring-2 ring-gold/40 bg-gold/10 text-gold-dark dark:text-gold scale-[1.03] shadow-sm"
                        : "border-border/80 dark:border-white/15 bg-neutral-50/50 dark:bg-white/5 text-foreground hover:border-gold/40 focus:border-gold focus:ring-2 focus:ring-gold/30"
                    }`}
                  />
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground text-center mt-2.5 flex items-center justify-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-gold shrink-0" />
                <span>Code expires in 10 minutes. Check your inbox &amp; spam folder.</span>
              </p>
            </div>

            {/* Verify & Activate Button */}
            <button
              type="button"
              onClick={() => handleVerifyOtp()}
              disabled={isVerifyingOtp || otpDigits.some((d) => d === "")}
              className="w-full h-11 sm:h-12 rounded-full bg-charcoal dark:bg-gold text-white dark:text-charcoal hover:bg-gold dark:hover:bg-gold-light hover:text-charcoal font-semibold text-xs uppercase tracking-[0.18em] flex items-center justify-center gap-2 transition-all duration-300 shadow-md hover:shadow-xl hover:scale-[1.01] active:scale-98 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:bg-charcoal dark:disabled:hover:bg-gold cursor-pointer"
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

            {/* Resend Cooldown Section */}
            <div className="pt-2.5 border-t border-border/60 text-center">
              <p className="text-xs text-muted-foreground">
                Didn&apos;t receive the email?{" "}
                {resendCooldown > 0 ? (
                  <span className="font-semibold text-foreground/80">
                    Resend in <span className="font-mono text-gold-dark dark:text-gold font-bold">{resendCooldown}s</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={isResendingOtp}
                    className="font-semibold text-gold-dark dark:text-gold hover:underline inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    {isResendingOtp ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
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
          <form onSubmit={handleSubmitForm} noValidate className="mt-5 space-y-3.5">
            {/* Full Name with Floating Notch Outline */}
            <div>
              <div
                className={`relative rounded-2xl border transition-all duration-200 ${
                  nameError
                    ? "border-rose-400 bg-rose-500/5 ring-1 ring-rose-400"
                    : "border-border/80 dark:border-white/15 bg-white dark:bg-neutral-900/60 focus-within:border-gold focus-within:ring-1 focus-within:ring-gold/30"
                }`}
              >
                <span
                  className={`absolute -top-2.5 left-3.5 px-1.5 text-[11px] font-semibold rounded-sm bg-white dark:bg-neutral-950 transition-colors pointer-events-none ${
                    nameError ? "text-rose-500" : "text-muted-foreground"
                  }`}
                >
                  Full Name *
                </span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (serverError) setServerError(null);
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
                  placeholder="e.g. Muhammad Hassan"
                  className="w-full h-11 px-3.5 text-sm bg-transparent text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
                />
              </div>
              {nameError && (
                <p className="mt-1 px-1 text-[11px] text-rose-500 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{nameError}</span>
                </p>
              )}
            </div>

            {/* Email Address with Floating Notch Outline */}
            <div>
              <div
                className={`relative rounded-2xl border transition-all duration-200 ${
                  emailError
                    ? "border-rose-400 bg-rose-500/5 ring-1 ring-rose-400"
                    : "border-border/80 dark:border-white/15 bg-white dark:bg-neutral-900/60 focus-within:border-gold focus-within:ring-1 focus-within:ring-gold/30"
                }`}
              >
                <span
                  className={`absolute -top-2.5 left-3.5 px-1.5 text-[11px] font-semibold rounded-sm bg-white dark:bg-neutral-950 transition-colors pointer-events-none ${
                    emailError ? "text-rose-500" : "text-muted-foreground"
                  }`}
                >
                  Email Address *
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (serverError) setServerError(null);
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                  placeholder="name@example.com"
                  className="w-full h-11 px-3.5 text-sm bg-transparent text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
                />
              </div>
              {emailError && (
                <p className="mt-1 px-1 text-[11px] text-rose-500 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{emailError}</span>
                </p>
              )}
            </div>

            {/* Mobile Number with Floating Notch Outline */}
            <div>
              <div
                className={`relative rounded-2xl border transition-all duration-200 ${
                  phoneError
                    ? "border-rose-400 bg-rose-500/5 ring-1 ring-rose-400"
                    : "border-border/80 dark:border-white/15 bg-white dark:bg-neutral-900/60 focus-within:border-gold focus-within:ring-1 focus-within:ring-gold/30"
                }`}
              >
                <span
                  className={`absolute -top-2.5 left-3.5 px-1.5 text-[11px] font-semibold rounded-sm bg-white dark:bg-neutral-950 transition-colors pointer-events-none ${
                    phoneError ? "text-rose-500" : "text-muted-foreground"
                  }`}
                >
                  Mobile Number <span className="text-[10px] font-normal opacity-80">(Optional)</span>
                </span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (serverError) setServerError(null);
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, phone: true }))}
                  placeholder="03001234567"
                  className="w-full h-11 px-3.5 text-sm bg-transparent text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
                />
              </div>
              {phoneError && (
                <p className="mt-1 px-1 text-[11px] text-rose-500 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{phoneError}</span>
                </p>
              )}
            </div>

            {/* Password Field with Notched Outline & Real-Time Indicator */}
            <div>
              <div
                className={`relative rounded-2xl border transition-all duration-200 ${
                  password.length > 0
                    ? strengthLabel === "Strong"
                      ? "border-emerald-500 bg-emerald-500/5 dark:bg-emerald-950/10"
                      : strengthLabel === "Good"
                      ? "border-emerald-500/80 bg-emerald-500/5"
                      : strengthLabel === "Fair"
                      ? "border-amber-400 bg-amber-500/5"
                      : "border-rose-400 bg-rose-500/5"
                    : "border-border/80 dark:border-white/15 bg-white dark:bg-neutral-900/60 focus-within:border-gold focus-within:ring-1 focus-within:ring-gold/30"
                }`}
              >
                {/* Floating Notch Label positioned on top-left border */}
                <span
                  className={`absolute -top-2.5 left-3.5 px-1.5 text-[11px] font-semibold rounded-sm bg-white dark:bg-neutral-950 transition-colors pointer-events-none ${
                    password.length > 0
                      ? strengthLabel === "Strong" || strengthLabel === "Good"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : strengthLabel === "Fair"
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-rose-500"
                      : "text-muted-foreground"
                  }`}
                >
                  Password *
                </span>

                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (serverError) setServerError(null);
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                  placeholder="At least 8 characters"
                  className="w-full h-11 px-3.5 pr-10 text-sm bg-transparent text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition p-1 cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {/* Password Strength Header & Progress Bar */}
              <div className="mt-2 space-y-1">
                <div className="flex items-center justify-between text-[11px] px-1">
                  <span className="text-muted-foreground">
                    Password Strength
                  </span>
                  <span
                    className={`font-semibold ${
                      strengthLabel === "Strong"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : strengthLabel === "Good"
                        ? "text-emerald-500"
                        : strengthLabel === "Fair"
                        ? "text-amber-500"
                        : strengthLabel === "Weak"
                        ? "text-rose-500"
                        : "text-muted-foreground"
                    }`}
                  >
                    {strengthLabel || "Too Short"}
                  </span>
                </div>

                {/* Progress Bar Line */}
                <div className="h-1.5 w-full bg-neutral-200/80 dark:bg-white/10 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 rounded-full ${
                      strengthLabel === "Strong"
                        ? "w-full bg-emerald-500"
                        : strengthLabel === "Good"
                        ? "w-3/4 bg-emerald-500"
                        : strengthLabel === "Fair"
                        ? "w-2/4 bg-amber-500"
                        : strengthLabel === "Weak"
                        ? "w-1/4 bg-rose-500"
                        : "w-0 bg-neutral-300"
                    }`}
                  />
                </div>

                {/* 5 Badges with Checkmarks: 8 Chars, A-Z, a-z, 123, @#$ */}
                <div className="flex items-center justify-between gap-1 pt-0.5 px-0.5 text-[10px]">
                  {/* 8 Chars */}
                  <div
                    className={`inline-flex items-center gap-1 transition-colors ${
                      hasMinLength
                        ? "text-emerald-600 dark:text-emerald-400 font-medium"
                        : "text-muted-foreground/70"
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0 transition-colors ${
                        hasMinLength
                          ? "bg-emerald-500 text-white"
                          : "bg-neutral-200 dark:bg-white/10 text-muted-foreground"
                      }`}
                    >
                      ✓
                    </span>
                    <span>8 Chars</span>
                  </div>

                  {/* A-Z */}
                  <div
                    className={`inline-flex items-center gap-1 transition-colors ${
                      hasUpper
                        ? "text-emerald-600 dark:text-emerald-400 font-medium"
                        : "text-muted-foreground/70"
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0 transition-colors ${
                        hasUpper
                          ? "bg-emerald-500 text-white"
                          : "bg-neutral-200 dark:bg-white/10 text-muted-foreground"
                      }`}
                    >
                      ✓
                    </span>
                    <span>A-Z</span>
                  </div>

                  {/* a-z */}
                  <div
                    className={`inline-flex items-center gap-1 transition-colors ${
                      hasLower
                        ? "text-emerald-600 dark:text-emerald-400 font-medium"
                        : "text-muted-foreground/70"
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0 transition-colors ${
                        hasLower
                          ? "bg-emerald-500 text-white"
                          : "bg-neutral-200 dark:bg-white/10 text-muted-foreground"
                      }`}
                    >
                      ✓
                    </span>
                    <span>a-z</span>
                  </div>

                  {/* 123 */}
                  <div
                    className={`inline-flex items-center gap-1 transition-colors ${
                      hasNumber
                        ? "text-emerald-600 dark:text-emerald-400 font-medium"
                        : "text-muted-foreground/70"
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0 transition-colors ${
                        hasNumber
                          ? "bg-emerald-500 text-white"
                          : "bg-neutral-200 dark:bg-white/10 text-muted-foreground"
                      }`}
                    >
                      ✓
                    </span>
                    <span>123</span>
                  </div>

                  {/* @#$ */}
                  <div
                    className={`inline-flex items-center gap-1 transition-colors ${
                      hasSpecial
                        ? "text-emerald-600 dark:text-emerald-400 font-medium"
                        : "text-muted-foreground/70"
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0 transition-colors ${
                        hasSpecial
                          ? "bg-emerald-500 text-white"
                          : "bg-neutral-200 dark:bg-white/10 text-muted-foreground"
                      }`}
                    >
                      ✓
                    </span>
                    <span>@#$</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Confirm Password with Matching Notched Outline */}
            <div>
              <div
                className={`relative rounded-2xl border transition-all duration-200 ${
                  confirmPassword.length > 0
                    ? passwordsMatch
                      ? "border-emerald-500 bg-emerald-500/5 dark:bg-emerald-950/10"
                      : "border-rose-400 bg-rose-500/5"
                    : "border-border/80 dark:border-white/15 bg-white dark:bg-neutral-900/60 focus-within:border-gold focus-within:ring-1 focus-within:ring-gold/30"
                }`}
              >
                {/* Floating Notch Label */}
                <span
                  className={`absolute -top-2.5 left-3.5 px-1.5 text-[11px] font-semibold rounded-sm bg-white dark:bg-neutral-950 transition-colors pointer-events-none ${
                    confirmPassword.length > 0
                      ? passwordsMatch
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-500"
                      : "text-muted-foreground"
                  }`}
                >
                  Confirm Password *
                </span>

                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (serverError) setServerError(null);
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, confirmPassword: true }))}
                  placeholder="Re-enter password"
                  className="w-full h-11 px-3.5 pr-10 text-sm bg-transparent text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
                />

                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition p-1 cursor-pointer"
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {confirmPassword.length > 0 && (
                <div className="flex items-center justify-between text-[11px] mt-1 px-1">
                  {passwordsMatch ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Passwords match
                    </span>
                  ) : (
                    <span className="text-rose-500 font-medium flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> Passwords do not match
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Micro Verification Note */}
            <p className="text-[11px] text-muted-foreground text-center flex items-center justify-center gap-1.5 pt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 text-gold shrink-0" />
              <span>A 6-digit verification code will be sent to your email</span>
            </p>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || !isPasswordValid || !passwordsMatch || !name.trim() || !isEmailValid}
              className="w-full h-11 sm:h-12 rounded-full bg-charcoal dark:bg-gold text-white dark:text-charcoal hover:bg-gold dark:hover:bg-gold-light hover:text-charcoal font-semibold text-xs uppercase tracking-[0.18em] flex items-center justify-center gap-2 transition-all duration-300 shadow-md hover:shadow-xl hover:scale-[1.01] active:scale-98 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <span>Create Account</span>
              )}
            </button>
          </form>
        )}

        {/* Footer Link */}
        <div className="mt-4 pt-3 border-t border-border/50 text-center text-xs text-muted-foreground">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-foreground underline underline-offset-4 hover:text-gold transition"
          >
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
