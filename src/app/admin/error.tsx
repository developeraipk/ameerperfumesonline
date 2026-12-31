"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw, ArrowLeft, AlertCircle } from "lucide-react";

export default function AdminErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Admin portal runtime error:", error);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-white dark:bg-[#141413] p-6 text-center space-y-4 shadow-xs">
        <div className="w-11 h-11 mx-auto rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 flex items-center justify-center text-rose-600 dark:text-rose-400">
          <AlertCircle className="w-5 h-5" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-base font-bold text-neutral-900 dark:text-white">
            Admin Page Load Error
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
            Is admin page ko load karte waqt technical error aaya. Retry karein ya dashboard par wapas jayein.
          </p>
          {error.digest && (
            <p className="text-[11px] font-mono text-neutral-400 pt-1">
              Ref ID: {error.digest}
            </p>
          )}
        </div>
        <div className="flex items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-neutral-900 dark:bg-gold text-white dark:text-black text-xs font-semibold cursor-pointer hover:opacity-90 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-neutral-200 dark:border-white/15 text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-white/5 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
