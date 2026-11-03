"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Lock, Mail, Phone, Sparkles, User, Eye, EyeOff, ArrowLeft } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      toast.error("Password must be at least 8 characters long.");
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
        toast.error(data.error?.message || "Failed to create account.");
        setLoading(false);
        return;
      }

      toast.success("Account created successfully. Please sign in.");
      router.push("/login");
    } catch {
      toast.error("Network error. Please try again.");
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

      {/* 2. Main Registration Card */}
      <div className="w-full max-w-md rounded-2xl sm:rounded-3xl border border-border/80 bg-surface/90 dark:bg-surface/50 backdrop-blur-xl p-8 sm:p-10 shadow-xl">
        {/* Header */}
        <div className="text-center">
          <Link href="/" className="inline-block group mb-2">
            <Image
              src="/images/logo.png"
              alt="Ameer Perfumes Official Logo"
              width={180}
              height={105}
              priority
              className="h-14 sm:h-16 w-auto mx-auto object-contain transition-transform group-hover:scale-105 drop-shadow-sm"
            />
          </Link>
          <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-gold-dark dark:text-gold">
            <Sparkles className="h-3.5 w-3.5 text-gold" />
            <span className="uppercase tracking-widest font-semibold">Create Member Profile</span>
          </div>
          <p className="mt-2 text-xs text-muted leading-relaxed">
            Join the connoisseurs circle for bespoke fragrances and order tracking.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
              Full Name
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Muhammad Hassan"
                className="w-full rounded-xl border border-border bg-background px-10 py-2.5 text-sm text-foreground placeholder:text-muted/60 focus:border-gold focus:outline-hidden transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hassan@example.com"
                className="w-full rounded-xl border border-border bg-background px-10 py-2.5 text-sm text-foreground placeholder:text-muted/60 focus:border-gold focus:outline-hidden transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
              Pakistani Mobile Number <span className="text-[10px] text-muted font-normal lowercase">(optional)</span>
            </label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="03001234567"
                className="w-full rounded-xl border border-border bg-background px-10 py-2.5 text-sm text-foreground placeholder:text-muted/60 focus:border-gold focus:outline-hidden transition-colors"
              />
            </div>
          </div>

          {/* Password with View Password Toggle */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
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

          {/* Confirm Password with View Password Toggle */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                type={showConfirmPassword ? "text" : "password"}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full rounded-xl border border-border bg-background pl-10 pr-11 py-2.5 text-sm text-foreground placeholder:text-muted/60 focus:border-gold focus:outline-hidden transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-foreground transition-colors cursor-pointer p-0.5 focus:outline-hidden"
                aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4 text-gold" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full mt-3 py-3 rounded-xl bg-charcoal dark:bg-gold text-white dark:text-charcoal hover:bg-gold dark:hover:bg-gold-light hover:text-charcoal font-bold text-xs uppercase tracking-[0.16em] transition-all shadow-none"
          >
            {loading ? "Creating Profile..." : "Register Account"}
          </Button>
        </form>

        {/* Footer Navigation */}
        <div className="mt-8 border-t border-border/70 pt-6 text-center text-xs text-muted">
          <span>Already registered? </span>
          <Link
            href="/login"
            className="font-semibold text-foreground hover:text-gold-dark dark:hover:text-gold underline-offset-4 hover:underline transition-colors"
          >
            Sign In Here
          </Link>
        </div>
      </div>
    </div>
  );
}
