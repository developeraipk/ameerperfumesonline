"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import { Eye, EyeOff, ArrowLeft, Loader2, AlertCircle } from "lucide-react";

function sanitizeCallbackUrl(url: string | null): string {
  if (!url) return "/account";
  const trimmed = url.trim();
  // Strictly allow only relative paths starting with a single '/'
  // Prevent protocol-relative URLs (e.g. '//evil.com'), backslash tricks ('/\evil.com'), and external schemes
  if (
    trimmed.startsWith("/") &&
    !trimmed.startsWith("//") &&
    !trimmed.startsWith("/\\") &&
    !trimmed.includes(":")
  ) {
    return trimmed;
  }
  return "/account";
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = sanitizeCallbackUrl(searchParams.get("callbackUrl"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Real-time validation states
  const [touched, setTouched] = useState({ email: false, password: false });
  const [serverError, setServerError] = useState<string | null>(null);

  // Email format validation
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const emailError =
    touched.email && !email.trim()
      ? "Email address is required."
      : touched.email && !isEmailValid
      ? "Please enter a valid email address (e.g. name@example.com)."
      : null;

  // Password validation
  const isPasswordValid = password.length >= 1;
  const passwordError =
    touched.password && !isPasswordValid
      ? "Password is required."
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    setServerError(null);

    if (!isEmailValid) {
      toast.error("Please enter a valid email address.");
      return;
    }
    if (!password) {
      toast.error("Password is required.");
      return;
    }

    if (loading) return;
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      if (res?.error) {
        setServerError("Invalid email or password. Please verify your credentials and try again.");
        toast.error("Invalid email or password.");
        setLoading(false);
        return;
      }

      toast.success("Welcome back to Ameer Perfumes.");

      let targetUrl = callbackUrl;
      if (callbackUrl === "/account") {
        try {
          const sessionRes = await fetch("/api/auth/session");
          if (sessionRes.ok) {
            const sessionData = await sessionRes.json();
            const role = sessionData?.user?.role;
            if (
              role === "SUPER_ADMIN" ||
              role === "ADMIN" ||
              role === "ORDER_ADMIN" ||
              role === "MANAGER" ||
              role === "STAFF"
            ) {
              targetUrl = "/admin";
            }
          }
        } catch {
          // fallback to default
        }
      }

      router.push(sanitizeCallbackUrl(targetUrl));
      router.refresh();
    } catch {
      setServerError("An unexpected network error occurred. Please try again.");
      toast.error("An unexpected error occurred.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12 font-sans text-neutral-900 dark:text-neutral-100">
      {/* Back to Home */}
      <div className="w-full max-w-sm mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Return to shop</span>
        </Link>
      </div>

      {/* Main Auth Card */}
      <div className="w-full max-w-sm rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 shadow-xs">
        {/* Header with Official Logo */}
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
          <h1 className="text-xl font-normal tracking-tight text-neutral-900 dark:text-neutral-100">
            Sign in
          </h1>
          <p className="mt-1 text-xs text-neutral-500">
            Enter your credentials to access your account.
          </p>
        </div>

        {/* Server Error Alert */}
        {serverError && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-xs text-red-700 dark:text-red-400 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
            <span className="leading-snug">{serverError}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Email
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
              className={`w-full h-12 px-3.5 text-sm bg-white dark:bg-neutral-900 border rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none transition ${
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

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300">
                Password
              </label>
            </div>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (serverError) setServerError(null);
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                placeholder="••••••••"
                className={`w-full h-12 px-3.5 pr-10 text-sm bg-white dark:bg-neutral-900 border rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none transition ${
                  passwordError
                    ? "border-red-500 focus:ring-1 focus:ring-red-500"
                    : "border-neutral-300 dark:border-neutral-700 focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition cursor-pointer p-1"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {passwordError && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{passwordError}</span>
              </p>
            )}
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-neutral-900 hover:bg-black text-white dark:bg-white dark:text-black dark:hover:bg-neutral-100 text-sm font-medium rounded-full flex items-center justify-center gap-2 transition cursor-pointer shadow-xs disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </button>
          </div>
        </form>

        {/* Footer Navigation */}
        <div className="mt-6 border-t border-neutral-200 dark:border-neutral-800 pt-5 text-center text-xs text-neutral-500 space-y-2">
          <div>
            <span>Don&apos;t have an account? </span>
            <Link
              href={`/register${callbackUrl !== "/account" ? `?callbackUrl=${encodeURIComponent(callbackUrl)}` : ""}`}
              className="font-medium text-neutral-900 dark:text-neutral-100 hover:underline transition"
            >
              Create one
            </Link>
          </div>
          <div>
            <a
              href="https://wa.me/923100988522?text=Hello%20Ameer%20Perfumes%20Concierge,%20I%20need%20assistance%20accessing%20my%20account."
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-neutral-500 hover:text-gold transition-colors inline-block"
            >
              Forgot password or need help? Chat with Concierge
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <LoginForm />
    </Suspense>
  );
}
