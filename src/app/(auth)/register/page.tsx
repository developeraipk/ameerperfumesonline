"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Lock, Mail, Phone, Sparkles, User } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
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
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md border border-border bg-surface p-8 shadow-sm sm:p-10">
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
          <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-gold-dark">
            <Sparkles className="h-3.5 w-3.5 text-gold" />
            <span className="uppercase tracking-widest font-medium">Create Member Profile</span>
          </div>
          <p className="mt-2 text-xs text-muted leading-relaxed">
            Join the connoisseurs circle for bespoke fragrances and order tracking.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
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
                className="w-full border border-border bg-background px-10 py-2.5 text-sm text-foreground placeholder:text-muted/60 focus:border-gold focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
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
                className="w-full border border-border bg-background px-10 py-2.5 text-sm text-foreground placeholder:text-muted/60 focus:border-gold focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
              Pakistani Mobile Number <span className="text-[10px] text-muted lowercase">(optional)</span>
            </label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="03001234567"
                className="w-full border border-border bg-background px-10 py-2.5 text-sm text-foreground placeholder:text-muted/60 focus:border-gold focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full border border-border bg-background px-10 py-2.5 text-sm text-foreground placeholder:text-muted/60 focus:border-gold focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full border border-border bg-background px-10 py-2.5 text-sm text-foreground placeholder:text-muted/60 focus:border-gold focus:outline-none transition-colors"
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full mt-3"
          >
            {loading ? "Creating Profile..." : "Register Account"}
          </Button>
        </form>

        {/* Footer Navigation */}
        <div className="mt-8 border-t border-border/70 pt-6 text-center text-xs text-muted">
          <span>Already registered? </span>
          <Link href="/login" className="font-medium text-foreground hover:text-gold-dark underline-offset-4 hover:underline">
            Sign In Here
          </Link>
        </div>
      </div>
    </div>
  );
}
