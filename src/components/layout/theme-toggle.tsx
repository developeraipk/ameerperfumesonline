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
      <button
        aria-label="Toggle theme"
        className={`p-2 rounded-full text-foreground/70 transition-colors ${className}`}
      >
        <Moon className="h-4 w-4 opacity-40" />
      </button>
    );
  }

  return (
    <button
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      className={`group relative p-2 rounded-full border border-border/60 bg-surface/50 hover:bg-surface hover:border-gold/60 text-foreground transition-all duration-300 focus:outline-hidden focus:ring-1 focus:ring-gold/50 ${className}`}
    >
      {theme === "dark" ? (
        <Sun className="h-4 w-4 text-gold transition-transform duration-500 rotate-0 group-hover:rotate-90 group-hover:text-gold-light" />
      ) : (
        <Moon className="h-4 w-4 text-foreground/80 transition-transform duration-500 -rotate-12 group-hover:rotate-0 group-hover:text-gold-dark" />
      )}
      <span className="sr-only">Toggle Dark / Light theme</span>
    </button>
  );
}
