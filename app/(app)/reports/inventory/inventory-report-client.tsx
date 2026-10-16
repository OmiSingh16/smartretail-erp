"use client";

import { useCallback, useState } from "react";
import {
  Package,
  IndianRupee,
  AlertTriangle,
  XCircle,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { ClayCard } from "@/components/shared/clay-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils/currency";
import { downloadCSV, toCSV } from "@/lib/utils/csv";
import { printPage } from "@/lib/utils/print";
import type { InventoryReportData, InventoryReportRow } from "../actions";
import { InventoryReportToolbar } from "./inventory-report-toolbar";

interface InventoryReportClientProps {
  initialData: InventoryReportData;
}

function StatusBadge({ status }: { status: InventoryReportRow["status"] }) {
  if (status === "out_of_stock") {
    return (
      <Badge
        variant="outline"
        className="border-destructive/30 bg-destructive/10 text-destructive font-normal gap-1"
      >
        <XCircle className="h-3 w-3" />
        Out
      </Badge>
    );
  }
  if (status === "low_stock") {
    return (
      <Badge
        variant="outline"
        className="border-warning/30 bg-warning/10 text-warning font-normal gap-1"
      >
        <AlertTriangle className="h-3 w-3" />
        Low
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="border-success/30 bg-success/10 text-success font-normal"
    >
      In Stock
    </Badge>
  );
}

export function InventoryReportClient({
  initialData,
}: InventoryReportClientProps) {
  const [data] = useState<InventoryReportData>(initialData);
  const [exporting, setExporting] = useState(false);

  const handleExport = useCallback(() => {
    setExporting(true);
    try {
      const csv = toCSV(data.rows, [
        { key: "name", label: "Product" },
        { key: "sku", label: "SKU" },
        { key: "category_name", label: "Category" },
        { key: "brand", label: "Brand" },
        { key: "current_stock", label: "Stock" },
        { key: "minimum_stock", label: "Min Stock" },
        { key: "purchase_price", label: "Cost" },
        { key: "selling_price", label: "Selling" },
        { key: "stock_value_at_cost", label: "Stock Value (Cost)" },
        { key: "stock_value_at_selling", label: "Stock Value (Selling)" },
        { key: "status", label: "Status" },
      ]);
      downloadCSV("inventory-report", csv);
      toast.success("CSV downloaded");
    } catch {
      toast.error("Could not export CSV");
    } finally {
      setExporting(false);
    }
  }, [data]);

  const handlePrint = useCallback(() => printPage(), []);

  const { summary, rows } = data;

  return (
    <div className="space-y-4">
      <InventoryReportToolbar
        onExport={handleExport}
        onPrint={handlePrint}
        exporting={exporting}
      />

      <div className="hidden print:block text-center border-b-2 border-black pb-3 mb-4">
        <h1 className="text-lg font-bold">Inventory Report</h1>
        <p className="text-xs">
          As of {new Date().toLocaleDateString("en-IN")}
        </p>
      </div>

      {/* KPI grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPICard
          label="Total Products"
          value={String(summary.totalProducts)}
          sub={`${summary.activeProducts} active`}
          icon={Package}
          tone="gold"
        />
        <KPICard
          label="Total Units"
          value={String(summary.totalUnits)}
          icon={TrendingUp}
          tone="default"
        />
        <KPICard
          label="Stock Value (Cost)"
          value={formatCurrency(summary.inventoryValueAtCost)}
          icon={IndianRupee}
          tone="gold"
        />
        <KPICard
          label="Stock Value (Selling)"
          value={formatCurrency(summary.inventoryValueAtSelling)}
          icon={IndianRupee}
          tone="success"
        />
      </div>

      {/* Alerts + potential profit */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <ClayCard padding="sm" className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-3.5 w-3.5 text-warning" />
            <span className="text-xs text-muted-foreground">Low Stock</span>
          </div>
          <span className="text-sm font-semibold tabular-nums text-warning">
            {summary.lowStockCount}
          </span>
        </ClayCard>

        <ClayCard padding="sm" className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <XCircle className="h-3.5 w-3.5 text-destructive" />
            <span className="text-xs text-muted-foreground">Out of Stock</span>
          </div>
          <span className="text-sm font-semibold tabular-nums text-destructive">
            {summary.outOfStockCount}
          </span>
        </ClayCard>

        <ClayCard padding="sm" className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-3.5 w-3.5 text-success" />
            <span className="text-xs text-muted-foreground">
              Potential Profit
            </span>
          </div>
          <span className="text-sm font-semibold tabular-nums text-success">
            {formatCurrency(summary.potentialProfit)}
          </span>
        </ClayCard>
      </div>

      {/* Detail table */}
      {rows.length === 0 ? (
        <div className="clay rounded-lg">
          <EmptyState
            icon={Package}
            title="No products yet"
            description="Add products to see inventory analysis."
          />
        </div>
      ) : (
        <div className="clay rounded-lg overflow-hidden">
          <div
            className="sticky-header overflow-auto"
            style={{ maxHeight: "calc(100vh - 460px)" }}
          >
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="text-left text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3">
                    Product
                  </th>
                  <th className="text-left text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 hidden md:table-cell">
                    Category
                  </th>
                  <th className="text-right text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-16">
                    Stock
                  </th>
                  <th className="text-right text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-20 hidden sm:table-cell">
                    Min
                  </th>
                  <th className="text-right text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-28 hidden lg:table-cell">
                    Cost
                  </th>
                  <th className="text-right text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-28">
                    Stock Value
                  </th>
                  <th className="text-center text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-24">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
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
                    <td className="px-4 py-3 text-sm text-muted-foreground hidden md:table-cell">
                      {row.category_name ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-foreground text-right font-medium">
                      {row.current_stock}
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-muted-foreground text-right hidden sm:table-cell">
                      {row.minimum_stock}
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-muted-foreground text-right hidden lg:table-cell">
                      {formatCurrency(row.purchase_price)}
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-primary text-right font-medium">
                      {formatCurrency(row.stock_value_at_cost)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <StatusBadge status={row.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-white/10 bg-white/[0.02]">
                  <td
                    colSpan={4}
                    className="px-4 py-3 text-sm font-semibold text-foreground"
                  >
                    Total ({rows.length} product
                    {rows.length === 1 ? "" : "s"} · {summary.totalUnits} units)
                  </td>
                  <td className="hidden lg:table-cell" />
                  <td className="px-4 py-3 text-sm font-bold text-primary tabular-nums text-right">
                    {formatCurrency(summary.inventoryValueAtCost)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      <div className="hidden print:block text-center text-xs pt-4 border-t border-black/20 mt-4">
        <p>Computer-generated report.</p>
      </div>
    </div>
  );
}

function KPICard({
  label,
  value,
  sub,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: string;
  sub?: string;
  icon: typeof Package;
  tone?: "gold" | "success" | "warning" | "default";
}) {
  const toneClass = {
    gold: "text-primary",
    success: "text-success",
    warning: "text-warning",
    default: "text-foreground",
  }[tone];

  const iconBg = {
    gold: "bg-primary/15 border-primary/25",
    success: "bg-success/15 border-success/25",
    warning: "bg-warning/15 border-warning/25",
    default: "bg-white/5 border-white/10",
  }[tone];

  return (
    <ClayCard padding="md" className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
          {label}
        </span>
        <div
          className={`h-7 w-7 rounded-lg ${iconBg} border flex items-center justify-center`}
        >
          <Icon className={`h-3.5 w-3.5 ${toneClass}`} />
        </div>
      </div>
      <div className={`text-lg font-semibold tabular-nums ${toneClass}`}>
        {value}
      </div>
      {sub && <div className="text-[10px] text-muted-foreground">{sub}</div>}
    </ClayCard>
  );
}