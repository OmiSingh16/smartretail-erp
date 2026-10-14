import { cn } from "@/lib/utils";
import { type LucideIcon } from "lucide-react";
import { type ReactNode } from "react";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  /** Action button(s) */
  action?: ReactNode;
  className?: string;
  /** Compact variant for inside cards */
  compact?: boolean;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        compact ? "py-10" : "py-16",
        className
      )}
    >
      {Icon && (
        <div
          className={cn(
            "rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-4",
            compact ? "h-12 w-12" : "h-14 w-14"
          )}
        >
          <Icon
            className={cn(
              "text-primary",
              compact ? "h-5 w-5" : "h-6 w-6"
            )}
          />
        </div>
      )}

      <h3
        className={cn(
          "font-semibold text-foreground",
          compact ? "text-sm" : "text-base"
        )}
      >
        {title}
      </h3>

      {description && (
        <p
          className={cn(
            "text-muted-foreground max-w-sm mt-1",
            compact ? "text-xs" : "text-sm"
          )}
        >
          {description}
        </p>
      )}

      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}