"use client";

import { useCallback, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  IndianRupee,
  Package,
} from "lucide-react";
import { toast } from "sonner";
import { ClayCard } from "@/components/shared/clay-card";
import { EmptyState } from "@/components/shared/empty-state";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import { downloadCSV, toCSV, buildCSVFilename } from "@/lib/utils/csv";
import { printPage } from "@/lib/utils/print";
import { getProfitReportAction, type ProfitReportData } from "../actions";
import { ProfitReportToolbar } from "./profit-report-toolbar";
import { cn } from "@/lib/utils";

interface ProfitReportClientProps {
  initialData: ProfitReportData;
}

export function ProfitReportClient({ initialData }: ProfitReportClientProps) {
  const searchParams = useSearchParams();
  const [data, setData] = useState<ProfitReportData>(initialData);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const from = searchParams.get("from") ?? "";
    const to = searchParams.get("to") ?? "";
    if (from === initialData.fromDate && to === initialData.toDate) return;

    let cancelled = false;
    setLoading(true);

    getProfitReportAction(from, to).then((result) => {
      if (cancelled) return;
      if (result.success) setData(result.data);
      else toast.error(result.error);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleExport = useCallback(() => {
    setExporting(true);
    try {
      const csv = toCSV(data.rows, [
        { key: "product_name", label: "Product" },
        { key: "product_sku", label: "SKU" },
        { key: "units_sold", label: "Units Sold" },
        { key: "revenue", label: "Revenue" },
        { key: "cost", label: "Cost" },
        { key: "profit", label: "Profit" },
        { key: "margin_percent", label: "Margin %" },
      ]);
      downloadCSV(
        buildCSVFilename("profit-report", data.fromDate, data.toDate),
        csv
      );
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
      <ProfitReportToolbar
        onExport={handleExport}
        onPrint={handlePrint}
        exporting={exporting}
      />

      {/* Print header */}
      <div className="hidden print:block text-center border-b-2 border-black pb-3 mb-4">
        <h1 className="text-lg font-bold">Profit Report</h1>
        <p className="text-xs">
          {formatDate(data.fromDate)} to {formatDate(data.toDate)}
        </p>
      </div>

      {/* KPI grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPICard
          label="Revenue"
          value={formatCurrency(summary.totalRevenue)}
          icon={TrendingUp}
          tone="gold"
        />
        <KPICard
          label="Cost (COGS)"
          value={formatCurrency(summary.totalCost)}
          icon={TrendingDown}
          tone="default"
        />
        <KPICard
          label="Gross Profit"
          value={formatCurrency(summary.grossProfit)}
          icon={BarChart3}
          tone={summary.grossProfit >= 0 ? "success" : "warning"}
        />
        <KPICard
          label="Margin"
          value={`${summary.marginPercent}%`}
          icon={IndianRupee}
          tone={summary.marginPercent >= 20 ? "success" : "warning"}
        />
      </div>

      {/* Secondary stats */}
      <div className="grid grid-cols-2 gap-3">
        <ClayCard padding="sm" className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Units Sold</span>
          <span className="text-sm font-medium tabular-nums text-foreground">
            {summary.unitsSold}
          </span>
        </ClayCard>
        <ClayCard padding="sm" className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Products</span>
          <span className="text-sm font-medium tabular-nums text-foreground">
            {rows.length}
          </span>
        </ClayCard>
      </div>

      {/* Formula card */}
      <ClayCard padding="sm">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium mb-1">
          Formula
        </div>
        <div className="text-xs text-muted-foreground">
          Gross Profit = Revenue (pre-GST) − Cost of Goods Sold
        </div>
      </ClayCard>

      {/* Detail table */}
      {rows.length === 0 ? (
        <div className="clay rounded-2xl">
          <EmptyState
            icon={BarChart3}
            title="No sales in this period"
            description="Profit is calculated from sales. Try a different date range."
          />
        </div>
      ) : (
        <div className="clay rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="text-left text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3">
                    Product
                  </th>
                  <th className="text-right text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-20 hidden md:table-cell">
                    Units
                  </th>
                  <th className="text-right text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-28">
                    Revenue
                  </th>
                  <th className="text-right text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-28 hidden sm:table-cell">
                    Cost
                  </th>
                  <th className="text-right text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-28">
                    Profit
                  </th>
                  <th className="text-right text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-20 hidden lg:table-cell">
                    Margin
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.product_id}
                    className="border-b border-white/5 last:border-b-0 hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="text-sm font-medium text-foreground">
                        {row.product_name}
                      </div>
                      <div className="text-xs text-muted-foreground font-mono mt-0.5">
                        {row.product_sku}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-muted-foreground text-right hidden md:table-cell">
                      {row.units_sold}
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-foreground text-right">
                      {formatCurrency(row.revenue)}
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-muted-foreground text-right hidden sm:table-cell">
                      {formatCurrency(row.cost)}
                    </td>
                    <td
                      className={cn(
                        "px-4 py-3 text-sm font-semibold tabular-nums text-right",
                        row.profit >= 0 ? "text-success" : "text-destructive"
                      )}
                    >
                      {formatCurrency(row.profit)}
                    </td>
                    <td
                      className={cn(
                        "px-4 py-3 text-sm tabular-nums text-right hidden lg:table-cell",
                        row.margin_percent >= 20
                          ? "text-success"
                          : row.margin_percent >= 0
                          ? "text-warning"
                          : "text-destructive"
                      )}
                    >
                      {row.margin_percent}%
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-white/10 bg-white/[0.02]">
                  <td
                    colSpan={2}
                    className="px-4 py-3 text-sm font-semibold text-foreground"
                  >
                    Total ({rows.length} product{rows.length === 1 ? "" : "s"})
                  </td>
                  <td className="px-4 py-3 text-sm font-bold text-primary tabular-nums text-right">
                    {formatCurrency(summary.totalRevenue)}
                  </td>
                  <td className="px-4 py-3 text-sm font-semibold text-foreground tabular-nums text-right hidden sm:table-cell">
                    {formatCurrency(summary.totalCost)}
                  </td>
                  <td
                    className={cn(
                      "px-4 py-3 text-sm font-bold tabular-nums text-right",
                      summary.grossProfit >= 0
                        ? "text-success"
                        : "text-destructive"
                    )}
                  >
                    {formatCurrency(summary.grossProfit)}
                  </td>
                  <td
                    className={cn(
                      "px-4 py-3 text-sm font-semibold tabular-nums text-right hidden lg:table-cell",
                      summary.marginPercent >= 20
                        ? "text-success"
                        : summary.marginPercent >= 0
                        ? "text-warning"
                        : "text-destructive"
                    )}
                  >
                    {summary.marginPercent}%
                  </td>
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
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: string;
  icon: typeof IndianRupee;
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
    </ClayCard>
  );
}