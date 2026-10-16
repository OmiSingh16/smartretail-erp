"use client";

import { type ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { EmptyState } from "./empty-state";
import type { LucideIcon } from "lucide-react";

// ────────────────────────────────────────────────────────────
// TYPES
// ────────────────────────────────────────────────────────────
export interface DataTableColumn<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  headerClassName?: string;
  cellClassName?: string;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  getRowKey: (row: T) => string;
  loading?: boolean;
  skeletonRows?: number;
  emptyState?: {
    icon?: LucideIcon;
    title: string;
    description?: string;
    action?: ReactNode;
  };
  onRowClick?: (row: T) => void;
  rowClassName?: (row: T) => string;
  className?: string;
}

// ────────────────────────────────────────────────────────────
// COMPONENT
// ────────────────────────────────────────────────────────────
export function DataTable<T>({
  columns,
  data,
  getRowKey,
  loading = false,
  skeletonRows = 5,
  emptyState,
  onRowClick,
  rowClassName,
  className,
}: DataTableProps<T>) {
  // ── LOADING ──
  if (loading) {
    return (
      <div className={cn("clay rounded-lg overflow-hidden", className)}>
        <div
          className="overflow-auto"
          style={{ maxHeight: "calc(100vh - 320px)" }}
        >
          <table className="w-full caption-bottom text-sm">
            <thead className="sticky top-0 z-20">
              <tr className="border-b border-white/5">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={cn(
                      "h-10 px-4 text-left align-middle text-xs uppercase tracking-wider text-muted-foreground font-medium whitespace-nowrap bg-[#131B2E] border-b border-white/5",
                      col.headerClassName
                    )}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: skeletonRows }).map((_, i) => (
                <tr key={i} className="border-b border-white/5">
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn("p-4 align-middle", col.cellClassName)}
                    >
                      <Skeleton className="h-4 w-full bg-white/5" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ── EMPTY ──
  if (!data || data.length === 0) {
    return (
      <div className={cn("clay rounded-lg", className)}>
        {emptyState ? (
          <EmptyState
            icon={emptyState.icon}
            title={emptyState.title}
            description={emptyState.description}
            action={emptyState.action}
          />
        ) : (
          <EmptyState title="No data" description="Nothing to show yet." />
        )}
      </div>
    );
  }

  // ── DATA ──
  return (
    <div className={cn("clay rounded-lg overflow-hidden", className)}>
      <div
        className="overflow-auto"
        style={{ maxHeight: "calc(100vh - 320px)" }}
      >
        <table className="w-full caption-bottom text-sm">
          <thead className="sticky top-0 z-20">
            <tr className="border-b border-white/5">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "h-10 px-4 text-left align-middle text-xs uppercase tracking-wider text-muted-foreground font-medium whitespace-nowrap bg-[#131B2E] border-b border-white/5",
                    col.headerClassName
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr
                key={getRowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  "table-row-hover border-b border-white/5",
                  onRowClick && "cursor-pointer",
                  rowClassName?.(row)
                )}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn("p-4 align-middle", col.cellClassName)}
                  >
                    {col.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}