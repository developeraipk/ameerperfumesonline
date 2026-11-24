import { cn } from "@/lib/utils";
import { type LucideIcon } from "lucide-react";

interface AdminPageHeaderProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  iconColor?: string;
  actions?: React.ReactNode;
  className?: string;
}

/**
 * Shared modern page header for all admin dashboard sections.
 * Renders a consistent title + optional description + action slot.
 */
export function AdminPageHeader({
  title,
  description,
  icon: Icon,
  iconColor = "text-gold",
  actions,
  className,
}: AdminPageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
        className
      )}
    >
      <div className="flex items-start gap-3">
        {Icon && (
          <div className="mt-0.5 w-9 h-9 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 flex items-center justify-center shrink-0">
            <Icon className={cn("w-4.5 h-4.5", iconColor)} />
          </div>
        )}
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            {title}
          </h1>
          {description && (
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 leading-relaxed max-w-lg">
              {description}
            </p>
          )}
        </div>
      </div>

      {actions && (
        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
          {actions}
        </div>
      )}
    </div>
  );
}
