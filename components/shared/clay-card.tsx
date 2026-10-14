import { cn } from "@/lib/utils";
import { forwardRef, type HTMLAttributes } from "react";

interface ClayCardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "strong" | "subtle" | "pressed";
  hover?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
}

const paddingMap = {
  none: "",
  sm: "p-4",
  md: "p-6",
  lg: "p-8",
};

const variantMap = {
  default: "clay",
  strong: "clay-strong",
  subtle: "clay-subtle",
  pressed: "clay-pressed",
};

export const ClayCard = forwardRef<HTMLDivElement, ClayCardProps>(
  (
    {
      className,
      variant = "default",
      hover = false,
      padding = "md",
      ...props
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        className={cn(
          variantMap[variant],
          paddingMap[padding],
          hover && "clay-hover",
          className
        )}
        {...props}
      />
    );
  }
);
ClayCard.displayName = "ClayCard";