"use client";

import { useMemo, useState } from "react";
import {
  Search,
  History,
  TrendingUp,
  TrendingDown,
  Sliders,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { formatDate } from "@/lib/utils/date";
import { cn } from "@/lib/utils";
import type { TransactionRow } from "./inventory-actions";

interface TransactionsTabProps {
  rows: TransactionRow[];
}

type TypeFilter =
  | "all"
  | "PURCHASE"
  | "SALE"
  | "RETURN"
  | "ADJUSTMENT"
  | "TRANSFER";

function TypeBadge({ type }: { type: TransactionRow["type"] }) {
  const config = {
    PURCHASE: {
      label: "Purchase",
      icon: TrendingUp,
      className: "border-success/30 bg-success/10 text-success",
    },
    SALE: {
      label: "Sale",
      icon: TrendingDown,
      className: "border-primary/30 bg-primary/10 text-primary",
    },
    RETURN: {
      label: "Return",
      icon: TrendingUp,
      className: "border-info/30 bg-info/10 text-info",
    },
    ADJUSTMENT: {
      label: "Adjust",
      icon: Sliders,
      className: "border-warning/30 bg-warning/10 text-warning",
    },
    TRANSFER: {
      label: "Transfer",
      icon: History,
      className: "border-white/15 bg-white/5 text-muted-foreground",
    },
  }[type];

  const Icon = config.icon;

  return (
    <Badge
      variant="outline"
      className={cn("font-normal gap-1 text-[10px]", config.className)}
    >
      <Icon className="h-2.5 w-2.5" />
      {config.label}
    </Badge>
  );
}

export function TransactionsTab({ rows }: TransactionsTabProps) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (typeFilter !== "all" && r.type !== typeFilter) return false;
      if (!q) return true;
      return (
        r.product_name.toLowerCase().includes(q) ||
        r.product_sku.toLowerCase().includes(q) ||
        (r.reason && r.reason.toLowerCase().includes(q))
      );
    });
  }, [rows, search, typeFilter]);

  const FILTERS: { key: TypeFilter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "PURCHASE", label: "Purchases" },
    { key: "SALE", label: "Sales" },
    { key: "ADJUSTMENT", label: "Adjustments" },
    { key: "RETURN", label: "Returns" },
  ];

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="clay rounded-lg p-3 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 lg:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10 pointer-events-none" />
          <Input
            placeholder="Search product or reason..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="clay-subtle h-9 pl-9 border-0 focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:ring-offset-0 text-sm"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setTypeFilter(f.key)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                typeFilter === f.key
                  ? "bg-primary text-primary-foreground"
                  : "bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Timeline */}
      {filtered.length === 0 ? (
        <div className="clay rounded-lg">
          <EmptyState
            icon={History}
            title="No transactions found"
            description="Inventory changes will appear here as they happen."
          />
        </div>
      ) : (
        <div className="clay rounded-lg overflow-hidden">
          <div
            className="sticky-header overflow-auto"
            style={{ maxHeight: "calc(100vh - 380px)" }}
          >
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="text-left text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-32">
                    Date
                  </th>
                  <th className="text-left text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3">
                    Product
                  </th>
                  <th className="text-center text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-28">
                    Type
                  </th>
                  <th className="text-right text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-24">
                    Change
                  </th>
                  <th className="text-right text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-28 hidden md:table-cell">
                    Stock
                  </th>
                  <th className="text-left text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 hidden lg:table-cell">
                    Reason
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => {
                  const isPositive = row.quantity > 0;
                  return (
                    <tr
                      key={row.id}
                      className="border-b border-white/5 last:border-b-0 hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums">
                        {formatDate(row.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm font-medium text-foreground">
                          {row.product_name}
                        </div>
                        <div className="text-xs text-muted-foreground font-mono mt-0.5">
                          {row.product_sku}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <TypeBadge type={row.type} />
                      </td>
                      <td
                        className={cn(
                          "px-4 py-3 text-sm tabular-nums text-right font-semibold",
                          isPositive ? "text-success" : "text-destructive"
                        )}
                      >
                        {isPositive ? "+" : ""}
                        {row.quantity}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums text-right hidden md:table-cell">
                        {row.stock_before} → {row.stock_after}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground hidden lg:table-cell max-w-[240px] truncate">
                        {row.reason ?? "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Footer with count */}
          <div className="px-4 py-3 border-t border-white/5 text-xs text-muted-foreground">
            Showing {filtered.length} of {rows.length} transaction
            {rows.length === 1 ? "" : "s"}
          </div>
        </div>
      )}
    </div>
  );
}