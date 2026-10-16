"use client";

import { useMemo, useState } from "react";
import {
  Search,
  Package,
  AlertTriangle,
  XCircle,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { formatCurrency } from "@/lib/utils/currency";
import { cn } from "@/lib/utils";
import type { StockRow } from "./inventory-actions";

interface StockTabProps {
  rows: StockRow[];
}

type StatusFilter = "all" | "in_stock" | "low_stock" | "out_of_stock";

function StatusBadge({ status }: { status: StockRow["status"] }) {
  if (status === "out_of_stock") {
    return (
      <Badge
        variant="outline"
        className="border-destructive/30 bg-destructive/10 text-destructive font-normal gap-1 text-[10px]"
      >
        <XCircle className="h-2.5 w-2.5" />
        Out
      </Badge>
    );
  }
  if (status === "low_stock") {
    return (
      <Badge
        variant="outline"
        className="border-warning/30 bg-warning/10 text-warning font-normal gap-1 text-[10px]"
      >
        <AlertTriangle className="h-2.5 w-2.5" />
        Low
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="border-success/30 bg-success/10 text-success font-normal text-[10px]"
    >
      In Stock
    </Badge>
  );
}

export function StockTab({ rows }: StockTabProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.sku.toLowerCase().includes(q) ||
        (r.brand && r.brand.toLowerCase().includes(q))
      );
    });
  }, [rows, search, statusFilter]);

  const summary = useMemo(() => {
    let totalUnits = 0;
    let totalValue = 0;
    let lowCount = 0;
    let outCount = 0;
    for (const r of filtered) {
      totalUnits += r.current_stock;
      totalValue += r.stock_value;
      if (r.status === "low_stock") lowCount++;
      if (r.status === "out_of_stock") outCount++;
    }
    return { totalUnits, totalValue, lowCount, outCount };
  }, [filtered]);

  const FILTERS: { key: StatusFilter; label: string }[] = [
    { key: "all", label: "All Products" },
    { key: "in_stock", label: "In Stock" },
    { key: "low_stock", label: "Low Stock" },
    { key: "out_of_stock", label: "Out of Stock" },
  ];

  return (
    <div className="space-y-4">
      {/* Summary row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <SummaryCard label="Products" value={String(filtered.length)} />
        <SummaryCard label="Total Units" value={String(summary.totalUnits)} />
        <SummaryCard
          label="Stock Value"
          value={formatCurrency(summary.totalValue)}
          tone="gold"
        />
        <SummaryCard
          label="Alerts"
          value={`${summary.lowCount + summary.outCount}`}
          sub={`${summary.lowCount} low · ${summary.outCount} out`}
          tone={summary.lowCount + summary.outCount > 0 ? "warning" : "default"}
        />
      </div>

      {/* Toolbar */}
      <div className="clay rounded-lg p-3 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 lg:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10 pointer-events-none" />
          <Input
            placeholder="Search products..."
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
              onClick={() => setStatusFilter(f.key)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                statusFilter === f.key
                  ? "bg-primary text-primary-foreground"
                  : "bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="clay rounded-lg">
          <EmptyState
            icon={Package}
            title={search ? "No matching products" : "No stock data"}
            description={
              search
                ? "Try a different search."
                : "Add products to start tracking inventory."
            }
          />
        </div>
      ) : (
        <div className="clay rounded-lg overflow-hidden">
          <div
            className="overflow-auto"
            style={{ maxHeight: "calc(100vh - 380px)" }}
          >
            <table className="w-full">
              <thead className="sticky top-0 z-20">
                <tr className="border-b border-white/5">
                  <th className="text-left text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 bg-[#131B2E] border-b border-white/5">
                    Product
                  </th>
                  <th className="text-left text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 hidden lg:table-cell bg-[#131B2E] border-b border-white/5">
                    Category
                  </th>
                  <th className="text-right text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-20 bg-[#131B2E] border-b border-white/5">
                    Stock
                  </th>
                  <th className="text-right text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-20 hidden md:table-cell bg-[#131B2E] border-b border-white/5">
                    Min
                  </th>
                  <th className="text-right text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-28 hidden lg:table-cell bg-[#131B2E] border-b border-white/5">
                    Value
                  </th>
                  <th className="text-center text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-24 bg-[#131B2E] border-b border-white/5">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-white/5 last:border-b-0 hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="text-sm font-medium text-foreground">
                        {row.name}
                      </div>
                      <div className="text-xs text-muted-foreground font-mono mt-0.5">
                        {row.sku}
                        {row.brand && (
                          <span className="ml-2 not-italic">
                            · {row.brand}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground hidden lg:table-cell">
                      {row.category_name ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-foreground text-right font-medium">
                      {row.current_stock}
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-muted-foreground text-right hidden md:table-cell">
                      {row.minimum_stock}
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-primary text-right hidden lg:table-cell font-medium">
                      {formatCurrency(row.stock_value)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <StatusBadge status={row.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  sub,
  tone = "default",
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "default" | "gold" | "warning";
}) {
  const toneClass = {
    default: "text-foreground",
    gold: "text-primary",
    warning: "text-warning",
  }[tone];

  return (
    <div className="clay rounded-lg p-3">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium mb-1">
        {label}
      </div>
      <div className={`text-base font-semibold tabular-nums ${toneClass}`}>
        {value}
      </div>
      {sub && (
        <div className="text-[10px] text-muted-foreground mt-0.5">{sub}</div>
      )}
    </div>
  );
}