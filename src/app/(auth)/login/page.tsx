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
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-radial from-amber-50/50 via-background to-background dark:from-gold/5 dark:via-background dark:to-background px-4 py-8 sm:py-14 font-sans text-foreground overflow-hidden selection:bg-gold/20 selection:text-gold-dark">
      {/* Decorative Luxury Ambient Lights */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-96 h-96 rounded-full bg-gold/15 dark:bg-gold/10 blur-3xl opacity-60" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-amber-500/10 dark:bg-gold/5 blur-3xl opacity-60" />

      {/* Back to Shop Pill */}
      <div className="w-full max-w-md sm:max-w-[460px] mb-4">
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface/80 dark:bg-white/5 border border-border/80 dark:border-white/10 text-xs font-medium text-muted-foreground hover:text-foreground hover:border-gold/50 backdrop-blur-md transition-all shadow-2xs group"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5 text-gold" />
          <span>Return to Shop</span>
        </Link>
      </div>

      {/* Main Elevated Luxury Card */}
      <div className="w-full max-w-md sm:max-w-[460px] rounded-3xl border border-border/80 dark:border-white/10 bg-surface/90 dark:bg-surface/75 backdrop-blur-xl p-6 sm:p-9 shadow-2xl relative overflow-hidden text-foreground">
        {/* Subtle Top Gold Filament */}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-gold to-transparent opacity-90" />

        {/* Header with Official Logo */}
        <div className="text-center">
          <div className="flex justify-center mb-3.5">
            <Link href="/" className="group inline-flex items-center justify-center">
              <Image
                src="/images/logo.png"
                alt="Ameer Perfumes Official Logo"
                width={160}
                height={90}
                priority
                className="h-12 w-auto object-contain transition-transform group-hover:scale-105"
              />
            </Link>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/15 border border-gold/30 text-gold-dark dark:text-gold text-[10px] uppercase font-bold tracking-[0.2em] mb-2.5 shadow-2xs">
            <span>Private Vault Access</span>
          </div>

          <h1 className="font-cinzel text-2xl sm:text-3xl font-medium tracking-tight text-foreground">
            Sign In
          </h1>
          <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
            Enter your credentials to access your luxury bespoke portfolio.
          </p>
        </div>

        {/* Server Error Alert */}
        {serverError && (
          <div className="mt-4 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-700 dark:text-rose-400 flex items-start gap-2.5 shadow-2xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
            <span className="leading-snug">{serverError}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-foreground/90 mb-1.5">
              Email Address *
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
              className={`w-full h-12 px-4 text-sm bg-surface-warm/40 dark:bg-white/5 border rounded-2xl text-foreground placeholder:text-muted-foreground focus:outline-none transition ${
                emailError
                  ? "border-rose-500 focus:ring-1 focus:ring-rose-500"
                  : "border-border/80 dark:border-white/15 focus:border-gold focus:ring-1 focus:ring-gold"
              }`}
            />
            {emailError && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{emailError}</span>
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-foreground/90 mb-1.5">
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
                placeholder="Enter your password"
                className={`w-full h-12 px-4 pr-11 text-sm bg-surface-warm/40 dark:bg-white/5 border rounded-2xl text-foreground placeholder:text-muted-foreground focus:outline-none transition ${
                  passwordError
                    ? "border-rose-500 focus:ring-1 focus:ring-rose-500"
                    : "border-border/80 dark:border-white/15 focus:border-gold focus:ring-1 focus:ring-gold"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition cursor-pointer p-1"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {passwordError && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{passwordError}</span>
              </p>
            )}
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 sm:h-13 rounded-full bg-charcoal dark:bg-gold text-white dark:text-charcoal hover:bg-gold dark:hover:bg-gold-light hover:text-charcoal font-semibold text-xs uppercase tracking-[0.18em] flex items-center justify-center gap-2 transition-all duration-300 shadow-md hover:shadow-xl hover:scale-[1.01] active:scale-98 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign In to Portfolio</span>
              )}
            </button>
          </div>
        </form>

        {/* Footer Navigation */}
        <div className="mt-6 border-t border-border/60 pt-5 text-center text-xs text-muted-foreground space-y-2">
          <div>
            <span>Don&apos;t have an account? </span>
            <Link
              href={`/register${callbackUrl !== "/account" ? `?callbackUrl=${encodeURIComponent(callbackUrl)}` : ""}`}
              className="font-medium text-foreground underline underline-offset-4 hover:text-gold transition"
            >
              Create one
            </Link>
          </div>
          <div>
            <a
              href="https://wa.me/923100988522?text=Hello%20Ameer%20Perfumes%20Concierge,%20I%20need%20assistance%20accessing%20my%20account."
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-muted-foreground hover:text-gold transition-colors inline-block"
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
