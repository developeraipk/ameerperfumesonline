"use client";

import { signOut } from "next-auth/react";
import { Badge } from "@/components/ui/badge";
import { LogOut, User } from "lucide-react";
import { Role } from "@prisma/client";

interface AdminHeaderProps {
  user: {
    id: string;
    name?: string | null;
    email: string;
    role: Role;
  };
}

export function AdminHeader({ user }: AdminHeaderProps) {
  const getRoleBadgeVariant = (role: Role): "gold" | "default" | "outline" => {
    switch (role) {
      case "ADMIN":
        return "gold";
      case "MANAGER":
        return "default";
      default:
        return "outline";
    }
  };

  return (
    <header className="h-16 border-b border-border bg-background px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <h1 className="font-serif text-lg tracking-wide text-foreground font-medium">
          Ameer Perfumes Management
        </h1>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
          <User className="w-4 h-4 text-gold" />
          <span className="font-medium text-foreground">{user.name || user.email}</span>
          <Badge variant={getRoleBadgeVariant(user.role)} className="text-[10px] uppercase">
            {user.role}
          </Badge>
        </div>

        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          title="Sign out"
          className="flex items-center gap-1.5 text-xs tracking-wider uppercase text-muted-foreground hover:text-red-500 transition-colors p-2 rounded-sm hover:bg-muted"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>
    </header>
  );
}
