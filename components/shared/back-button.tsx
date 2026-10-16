"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

interface BackButtonProps {
  /** Where to navigate on click */
  href: string;
  /** Label text (optional) */
  label?: string;
  /** Show only arrow */
  iconOnly?: boolean;
  className?: string;
}

export function BackButton({
  href,
  label,
  iconOnly = false,
  className,
}: BackButtonProps) {
  if (iconOnly) {
    return (
      <Link
        href={href}
        className={cn(
          "inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors shrink-0",
          "bg-[#0B1220] text-[#F5EFE0] hover:bg-[#1a2333]",
          className
        )}
        aria-label={label ?? "Back"}
        title={label ?? "Back"}
      >
        <ArrowLeft className="h-4 w-4" stroke="#F5EFE0" />
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 h-9 px-4 rounded-lg transition-colors",
        "bg-[#0B1220] text-[#F5EFE0] text-sm font-medium hover:bg-[#1a2333]",
        className
      )}
    >
      <ArrowLeft className="h-3.5 w-3.5" stroke="#F5EFE0" />
      {label ?? "Back"}
    </Link>
  );
}