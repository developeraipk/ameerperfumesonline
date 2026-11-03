"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Lock, Mail, Sparkles, Eye, EyeOff, ArrowLeft } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      if (res?.error) {
        toast.error("Invalid email or password. Please verify your credentials.");
        setLoading(false);
        return;
      }

      toast.success("Welcome back to Ameer Perfumes.");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("An unexpected error occurred. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      {/* 1. Proper Back to Home Button Above Card */}
      <div className="w-full max-w-md mb-4 flex items-center justify-between">
        <Link
          href="/"
          className="group inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] font-semibold text-muted hover:text-gold transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
          <span>Back to Home</span>
        </Link>
      </div>

      {/* 2. Main Auth Card */}
      <div className="w-full max-w-md rounded-2xl sm:rounded-3xl border border-border/80 bg-surface/90 dark:bg-surface/50 backdrop-blur-xl p-8 sm:p-10 shadow-xl">
        {/* Header with Official Logo */}
        <div className="text-center">
          <Link href="/" className="inline-block group mb-2">
            <Image
              src="/images/logo.png"
              alt="Ameer Perfumes Official Logo"
              width={180}
              height={105}
              priority
              className="h-14 sm:h-16 w-auto mx-auto object-contain transition-transform group-hover:scale-105"
            />
          </Link>
          <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-gold-dark dark:text-gold">
            <Sparkles className="h-3.5 w-3.5 text-gold" />
            <span className="uppercase tracking-widest font-semibold">Customer Sign In</span>
          </div>
          <p className="mt-2 text-xs text-muted leading-relaxed">
            Enter your credentials to access your luxury fragrance account.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          {/* Email Input */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="connoisseur@example.com"
                className="w-full rounded-xl border border-border bg-background px-10 py-2.5 text-sm text-foreground placeholder:text-muted/60 focus:border-gold focus:outline-hidden transition-colors"
              />
            </div>
          </div>

          {/* Password Input with Show/Hide Toggle */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Password
              </label>
              <span className="text-[11px] text-muted hover:text-gold-dark dark:hover:text-gold cursor-pointer transition-colors">
                Forgot password?
              </span>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-border bg-background pl-10 pr-11 py-2.5 text-sm text-foreground placeholder:text-muted/60 focus:border-gold focus:outline-hidden transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-foreground transition-colors cursor-pointer p-0.5 focus:outline-hidden"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4 text-gold" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 rounded-xl bg-charcoal dark:bg-gold text-white dark:text-charcoal hover:bg-gold dark:hover:bg-gold-light hover:text-charcoal font-bold text-xs uppercase tracking-[0.16em] transition-all shadow-none"
          >
            {loading ? "Authenticating..." : "Sign In to Account"}
          </Button>
        </form>

        {/* Footer Navigation */}
        <div className="mt-8 border-t border-border/70 pt-6 text-center text-xs text-muted">
          <span>New to Ameer Perfumes? </span>
          <Link
            href="/register"
            className="font-semibold text-foreground hover:text-gold-dark dark:hover:text-gold underline-offset-4 hover:underline transition-colors"
          >
            Create an Account
          </Link>
        </div>
      </div>
    </div>
  );
}
