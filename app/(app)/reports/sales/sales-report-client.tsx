"use client";

import { useCallback, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  TrendingUp,
  IndianRupee,
  Receipt,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { ClayCard } from "@/components/shared/clay-card";
import { EmptyState } from "@/components/shared/empty-state";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import { downloadCSV, toCSV, buildCSVFilename } from "@/lib/utils/csv";
import { printPage } from "@/lib/utils/print";
import { getSalesReportAction, type SalesReportData } from "../actions";
import { SalesReportToolbar } from "./sales-report-toolbar";

interface SalesReportClientProps {
  initialData: SalesReportData;
}

export function SalesReportClient({ initialData }: SalesReportClientProps) {
  const searchParams = useSearchParams();
  const [data, setData] = useState<SalesReportData>(initialData);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const from = searchParams.get("from") ?? "";
    const to = searchParams.get("to") ?? "";

    // Skip if unchanged from initial
    if (from === initialData.fromDate && to === initialData.toDate) return;

    let cancelled = false;
    setLoading(true);

    getSalesReportAction(from, to).then((result) => {
      if (cancelled) return;
      if (result.success) {
        setData(result.data);
      } else {
        toast.error(result.error);
      }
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
        { key: "invoice_number", label: "Invoice" },
        { key: "sale_date", label: "Date" },
        { key: "customer_name", label: "Customer" },
        { key: "item_count", label: "Items" },
        { key: "grand_total", label: "Grand Total" },
        { key: "paid_amount", label: "Paid" },
        { key: "due_amount", label: "Due" },
        { key: "payment_status", label: "Payment Status" },
      ]);

      downloadCSV(
        buildCSVFilename("sales-report", data.fromDate, data.toDate),
        csv
      );
      toast.success("CSV downloaded");
    } catch {
      toast.error("Could not export CSV");
    } finally {
      setExporting(false);
    }
  }, [data]);

  const handlePrint = useCallback(() => {
    printPage();
  }, []);

  const { summary, rows } = data;

  return (
    <div className="space-y-4">
      <SalesReportToolbar
        onExport={handleExport}
        onPrint={handlePrint}
        exporting={exporting}
      />

      {/* Print header (only visible in print) */}
      <div className="hidden print:block text-center border-b-2 border-black pb-3 mb-4">
        <h1 className="text-lg font-bold">Sales Report</h1>
        <p className="text-xs">
          {formatDate(data.fromDate)} to {formatDate(data.toDate)}
        </p>
      </div>

      {/* KPI grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPICard
          label="Total Sales"
          value={formatCurrency(summary.totalSales)}
          icon={TrendingUp}
          tone="gold"
        />
        <KPICard
          label="Invoices"
          value={String(summary.invoiceCount)}
          icon={Receipt}
          tone="default"
        />
        <KPICard
          label="Paid"
          value={formatCurrency(summary.totalPaid)}
          icon={CheckCircle2}
          tone="success"
        />
        <KPICard
          label="Outstanding"
          value={formatCurrency(summary.totalDue)}
          icon={AlertCircle}
          tone={summary.totalDue > 0 ? "warning" : "default"}
        />
      </div>

      {/* Secondary stats */}
      <div className="grid grid-cols-2 gap-3">
        <ClayCard padding="sm" className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Total GST</span>
          <span className="text-sm font-medium tabular-nums text-foreground">
            {formatCurrency(summary.totalGst)}
          </span>
        </ClayCard>
        <ClayCard padding="sm" className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Total Discount</span>
          <span className="text-sm font-medium tabular-nums text-foreground">
            {formatCurrency(summary.totalDiscount)}
          </span>
        </ClayCard>
      </div>

      {/* Detail table */}
      {rows.length === 0 ? (
        <div className="clay rounded-2xl">
          <EmptyState
            icon={Receipt}
            title="No sales in this period"
            description="Try a different date range or check back later."
          />
        </div>
      ) : (
        <div className="clay rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="text-left text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3">
                    Invoice
                  </th>
                  <th className="text-left text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3">
                    Date
                  </th>
                  <th className="text-left text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 hidden md:table-cell">
                    Customer
                  </th>
                  <th className="text-right text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 hidden lg:table-cell">
                    Items
                  </th>
                  <th className="text-right text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3">
                    Amount
                  </th>
                  <th className="text-right text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 hidden sm:table-cell">
                    Paid
                  </th>
                  <th className="text-right text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 hidden sm:table-cell">
                    Due
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-white/5 last:border-b-0 hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="px-4 py-3 text-sm font-mono text-foreground">
                      {row.invoice_number}
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {formatDate(row.sale_date)}
                    </td>
                    <td className="px-4 py-3 text-sm text-foreground hidden md:table-cell">
                      {row.customer_name ?? (
                        <span className="text-muted-foreground italic">
                          Walk-in
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground tabular-nums text-right hidden lg:table-cell">
                      {row.item_count}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-primary tabular-nums text-right">
                      {formatCurrency(row.grand_total)}
                    </td>
                    <td className="px-4 py-3 text-sm text-foreground tabular-nums text-right hidden sm:table-cell">
                      {formatCurrency(row.paid_amount)}
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-right hidden sm:table-cell">
                      {row.due_amount > 0 ? (
                        <span className="text-warning font-medium">
                          {formatCurrency(row.due_amount)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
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
                    Total ({rows.length} invoice
                    {rows.length === 1 ? "" : "s"})
                  </td>
                  <td className="px-4 py-3 text-sm font-bold text-primary tabular-nums text-right">
                    {formatCurrency(summary.totalSales)}
                  </td>
                  <td className="px-4 py-3 text-sm font-semibold text-foreground tabular-nums text-right hidden sm:table-cell">
                    {formatCurrency(summary.totalPaid)}
                  </td>
                  <td className="px-4 py-3 text-sm font-semibold text-warning tabular-nums text-right hidden sm:table-cell">
                    {summary.totalDue > 0
                      ? formatCurrency(summary.totalDue)
                      : "—"}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Print footer */}
      <div className="hidden print:block text-center text-xs pt-4 border-t border-black/20 mt-4">
        <p>Computer-generated report.</p>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────
// KPI CARD
// ────────────────────────────────────────────────────────────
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