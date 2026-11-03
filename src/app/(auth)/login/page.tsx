"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Lock, Mail, Sparkles } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
            <span className="uppercase tracking-widest font-medium">Customer Sign In</span>
          </div>
          <p className="mt-2 text-xs text-muted leading-relaxed">
            Enter your credentials to access your luxury fragrance account.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1.5">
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
                className="w-full border border-border bg-background px-10 py-2.5 text-sm text-foreground placeholder:text-muted/60 focus:border-gold focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Password
              </label>
              <span className="text-[11px] text-muted hover:text-gold-dark cursor-pointer">
                Forgot password?
              </span>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full border border-border bg-background px-10 py-2.5 text-sm text-foreground placeholder:text-muted/60 focus:border-gold focus:outline-none transition-colors"
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full mt-2"
          >
            {loading ? "Authenticating..." : "Sign In to Account"}
          </Button>
        </form>

        {/* Footer Navigation */}
        <div className="mt-8 border-t border-border/70 pt-6 text-center text-xs text-muted">
          <span>New to Ameer Perfumes? </span>
          <Link href="/register" className="font-medium text-foreground hover:text-gold-dark underline-offset-4 hover:underline">
            Create an Account
          </Link>
        </div>
      </div>
    </div>
  );
}
