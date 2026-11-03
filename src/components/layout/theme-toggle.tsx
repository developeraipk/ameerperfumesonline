"use client";

import { useSyncExternalStore, useState } from "react";
import { Sun, Moon } from "lucide-react";

function useIsMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}

function getInitialTheme(): "light" | "dark" {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const isMounted = useIsMounted();
  const [theme, setTheme] = useState<"light" | "dark">(() => getInitialTheme());

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);

    const root = document.documentElement;
    if (nextTheme === "dark") {
      root.classList.add("dark");
      root.classList.remove("light");
      try {
        localStorage.setItem("ameer-theme", "dark");
      } catch {}
    } else {
      root.classList.remove("dark");
      root.classList.add("light");
      try {
        localStorage.setItem("ameer-theme", "light");
      } catch {}
    }
  };

  if (!isMounted) {
    return (
      <div className={`w-14 h-7 rounded-full bg-surface border border-border/80 ${className}`} />
    );
  }

  const isDark = theme === "dark";

  return (
    <button
      onClick={toggleTheme}
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
      title={`Switch to ${isDark ? "light" : "dark"} mode`}
      className={`relative inline-flex h-8 w-15 shrink-0 cursor-pointer items-center rounded-full border border-border/80 bg-surface-warm/80 p-1 transition-colors duration-300 focus:outline-hidden focus:ring-2 focus:ring-gold/50 shadow-inner ${className}`}
    >
      {/* Background Icons */}
      <span className="flex w-full justify-between px-1 text-[10px]">
        <Sun className="h-3.5 w-3.5 text-amber-500 opacity-70" />
        <Moon className="h-3.5 w-3.5 text-gold opacity-70" />
      </span>

      {/* Animated Sliding Thumb */}
      <span
        className={`absolute left-1 inline-flex h-6 w-6 transform items-center justify-center rounded-full bg-white dark:bg-charcoal text-foreground shadow-md transition-transform duration-300 ease-out ${
          isDark ? "translate-x-7 bg-charcoal text-gold" : "translate-x-0 bg-white text-amber-500"
        }`}
      >
        {isDark ? (
          <Moon className="h-3.5 w-3.5 text-gold transition-transform duration-300 -rotate-12" />
        ) : (
          <Sun className="h-3.5 w-3.5 text-amber-500 transition-transform duration-300 rotate-0" />
        )}
      </span>
      <span className="sr-only">Toggle dark and light mode</span>
    </button>
  );
}
