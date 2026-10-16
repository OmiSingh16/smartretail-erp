"use client";

import { useCallback, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Users,
  IndianRupee,
  Receipt,
  AlertCircle,
  ArrowRight,
  Phone,
} from "lucide-react";
import { toast } from "sonner";
import { ClayCard } from "@/components/shared/clay-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import { downloadCSV, toCSV, buildCSVFilename } from "@/lib/utils/csv";
import { printPage } from "@/lib/utils/print";
import { getCustomerReportAction, type CustomerReportData } from "../actions";
import { CustomersReportToolbar } from "./customers-report-toolbar";
import { cn } from "@/lib/utils";

interface CustomersReportClientProps {
  initialData: CustomerReportData;
}

export function CustomersReportClient({
  initialData,
}: CustomersReportClientProps) {
  const searchParams = useSearchParams();
  const [data, setData] = useState<CustomerReportData>(initialData);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const from = searchParams.get("from") ?? "";
    const to = searchParams.get("to") ?? "";
    if (from === initialData.fromDate && to === initialData.toDate) return;

    let cancelled = false;

    getCustomerReportAction(from, to).then((result) => {
      if (cancelled) return;
      if (result.success) setData(result.data);
      else toast.error(result.error);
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
        { key: "name", label: "Customer" },
        { key: "phone", label: "Phone" },
        { key: "email", label: "Email" },
        { key: "gstin", label: "GSTIN" },
        { key: "invoice_count", label: "Invoices" },
        { key: "total_purchases", label: "Total Purchases" },
        { key: "total_paid", label: "Total Paid" },
        { key: "outstanding", label: "Outstanding" },
        { key: "last_purchase_date", label: "Last Purchase" },
      ]);
      downloadCSV(
        buildCSVFilename("customers-report", data.fromDate, data.toDate),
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
      <CustomersReportToolbar
        onExport={handleExport}
        onPrint={handlePrint}
        exporting={exporting}
      />

      <div className="hidden print:block text-center border-b-2 border-black pb-3 mb-4">
        <h1 className="text-lg font-bold">Customer Report</h1>
        <p className="text-xs">
          {formatDate(data.fromDate)} to {formatDate(data.toDate)}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPICard
          label="Total Customers"
          value={String(summary.totalCustomers)}
          sub={`${summary.activeCustomers} active`}
          icon={Users}
          tone="gold"
        />
        <KPICard
          label="Invoices"
          value={String(summary.totalInvoices)}
          icon={Receipt}
          tone="default"
        />
        <KPICard
          label="Revenue"
          value={formatCurrency(summary.totalRevenue)}
          icon={IndianRupee}
          tone="gold"
        />
        <KPICard
          label="Outstanding"
          value={formatCurrency(summary.totalOutstanding)}
          icon={AlertCircle}
          tone={summary.totalOutstanding > 0 ? "warning" : "success"}
        />
      </div>

      {rows.length === 0 ? (
        <div className="clay rounded-2xl">
          <EmptyState
            icon={Users}
            title="No customers yet"
            description="Add customers and start selling to see insights here."
          />
        </div>
      ) : (
        <div className="clay rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="text-left text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3">
                    Customer
                  </th>
                  <th className="text-right text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-20 hidden md:table-cell">
                    Invoices
                  </th>
                  <th className="text-right text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-32">
                    Total Purchases
                  </th>
                  <th className="text-right text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-28 hidden sm:table-cell">
                    Paid
                  </th>
                  <th className="text-right text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-28">
                    Outstanding
                  </th>
                  <th className="text-left text-xs uppercase tracking-wider text-muted-foreground font-medium px-4 py-3 w-32 hidden lg:table-cell">
                    Last Purchase
                  </th>
                  <th className="w-10" />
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
                      <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        <Phone className="h-3 w-3" />
                        {row.phone}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-muted-foreground text-right hidden md:table-cell">
                      {row.invoice_count}
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-primary text-right font-medium">
                      {formatCurrency(row.total_purchases)}
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-muted-foreground text-right hidden sm:table-cell">
                      {formatCurrency(row.total_paid)}
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-right">
                      {row.outstanding > 0 ? (
                        <span className="text-warning font-medium">
                          {formatCurrency(row.outstanding)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground hidden lg:table-cell">
                      {row.last_purchase_date
                        ? formatDate(row.last_purchase_date)
                        : "—"}
                    </td>
                    <td className="px-4 py-3 no-print">
                      <Link
                        href={`/customers/${row.id}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:text-primary hover:bg-white/5 transition-colors"
                        title="View customer"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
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
                    Total ({rows.length} customer
                    {rows.length === 1 ? "" : "s"})
                  </td>
                  <td className="px-4 py-3 text-sm font-bold text-primary tabular-nums text-right">
                    {formatCurrency(summary.totalRevenue)}
                  </td>
                  <td className="hidden sm:table-cell" />
                  <td className="px-4 py-3 text-sm font-semibold text-warning tabular-nums text-right">
                    {summary.totalOutstanding > 0
                      ? formatCurrency(summary.totalOutstanding)
                      : "—"}
                  </td>
                  <td className="hidden lg:table-cell" />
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
  icon: typeof Users;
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