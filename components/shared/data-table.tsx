"use client";

import { type ReactNode } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { EmptyState } from "./empty-state";
import type { LucideIcon } from "lucide-react";

// ────────────────────────────────────────────────────────────
// TYPES
// ────────────────────────────────────────────────────────────
export interface DataTableColumn<T> {
  /** Unique key for the column */
  key: string;
  /** Header label */
  header: ReactNode;
  /** Cell renderer */
  cell: (row: T) => ReactNode;
  /** Extra classes on header cell */
  headerClassName?: string;
  /** Extra classes on body cells */
  cellClassName?: string;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  /** Row key extractor */
  getRowKey: (row: T) => string;
  /** Loading state — shows skeleton rows */
  loading?: boolean;
  /** Skeleton row count when loading */
  skeletonRows?: number;
  /** Empty state props */
  emptyState?: {
    icon?: LucideIcon;
    title: string;
    description?: string;
    action?: ReactNode;
  };
  /** Click handler on row */
  onRowClick?: (row: T) => void;
  /** Extra classes per row */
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
  // Loading state — skeleton rows
  if (loading) {
    return (
      <div className={cn("clay rounded-2xl overflow-hidden", className)}>
        <Table>
          <TableHeader>
            <TableRow className="border-white/5 hover:bg-transparent">
              {columns.map((col) => (
                <TableHead
                  key={col.key}
                  className={cn(
                    "text-xs uppercase tracking-wider text-muted-foreground font-medium",
                    col.headerClassName
                  )}
                >
                  {col.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: skeletonRows }).map((_, i) => (
              <TableRow
                key={i}
                className="border-white/5 hover:bg-transparent"
              >
                {columns.map((col) => (
                  <TableCell
                    key={col.key}
                    className={cn("py-3", col.cellClassName)}
                  >
                    <Skeleton className="h-4 w-full bg-white/5" />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }

  // Empty state
  if (!data || data.length === 0) {
    return (
      <div className={cn("clay rounded-2xl", className)}>
        {emptyState ? (
          <EmptyState
            icon={emptyState.icon}
            title={emptyState.title}
            description={emptyState.description}
            action={emptyState.action}
          />
        ) : (
          <EmptyState
            title="No data"
            description="Nothing to show yet."
          />
        )}
      </div>
    );
  }

  // Data table
  return (
    <div className={cn("clay rounded-2xl overflow-hidden", className)}>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-white/5 hover:bg-transparent">
              {columns.map((col) => (
                <TableHead
                  key={col.key}
                  className={cn(
                    "text-xs uppercase tracking-wider text-muted-foreground font-medium",
                    col.headerClassName
                  )}
                >
                  {col.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row) => (
              <TableRow
                key={getRowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  "border-white/5 transition-colors",
                  onRowClick && "cursor-pointer hover:bg-white/[0.03]",
                  rowClassName?.(row)
                )}
              >
                {columns.map((col) => (
                  <TableCell
                    key={col.key}
                    className={cn("py-3", col.cellClassName)}
                  >
                    {col.cell(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}