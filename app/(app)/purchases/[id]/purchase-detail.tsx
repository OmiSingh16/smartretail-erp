"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Truck,
  CheckCircle2,
  AlertCircle,
  Clock,
  IndianRupee,
  Package,
  Calendar,
  FileText,
} from "lucide-react";

import { ClayCard } from "@/components/shared/clay-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import { cn } from "@/lib/utils";
import type { PurchaseDetail as PurchaseDetailType } from "../actions";
import { PurchasePrintButton } from "./purchase-print-button";

interface PurchaseDetailProps {
  purchase: PurchaseDetailType;
}

function PaymentStatusBadge({
  status,
}: {
  status: "PAID" | "PARTIAL" | "DUE";
}) {
  if (status === "PAID") {
    return (
      <Badge
        variant="outline"
        className="border-success/30 bg-success/10 text-success font-normal gap-1"
      >
        <CheckCircle2 className="h-3 w-3" />
        Paid
      </Badge>
    );
  }
  if (status === "PARTIAL") {
    return (
      <Badge
        variant="outline"
        className="border-warning/30 bg-warning/10 text-warning font-normal gap-1"
      >
        <Clock className="h-3 w-3" />
        Partial
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="border-destructive/30 bg-destructive/10 text-destructive font-normal gap-1"
    >
      <AlertCircle className="h-3 w-3" />
      Due
    </Badge>
  );
}

export function PurchaseDetail({ purchase }: PurchaseDetailProps) {
  const router = useRouter();

  return (
    <div className="space-y-4 animate-fade-in">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 no-print">
        <div className="flex items-center gap-3">
          <button
  type="button"
  onClick={() => router.push("/purchases")}
  style={{
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "36px",
    height: "36px",
    borderRadius: "8px",
    border: "none",
    background: "#0B1220",
    color: "#F5EFE0",
    cursor: "pointer",
    transition: "background 0.2s ease",
    flexShrink: 0,
  }}
  onMouseEnter={(e) => {
    e.currentTarget.style.background = "#1a2333";
  }}
  onMouseLeave={(e) => {
    e.currentTarget.style.background = "#0B1220";
  }}
  aria-label="Back to purchases"
>
  <ArrowLeft
    style={{ width: "16px", height: "16px", color: "#F5EFE0" }}
    stroke="#F5EFE0"
  />
</button>
          <div>
            <h1 className="text-xl font-semibold tracking-tight font-mono">
              {purchase.invoice_number}
            </h1>
            <p className="text-xs text-muted-foreground">
              Purchase from {purchase.supplier_name ?? "supplier"} ·{" "}
              {formatDate(purchase.purchase_date)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <PaymentStatusBadge status={purchase.payment_status} />
          <PurchasePrintButton />
        </div>
      </div>

      {/* ── Print header (only shows in print) ── */}
      <div className="hidden print:block print-header">
        <div className="flex justify-between items-start border-b border-black pb-3 mb-4">
          <div>
            <h1 className="text-lg font-bold">SmartRetail ERP</h1>
            <p className="text-xs">Purchase Invoice</p>
          </div>
          <div className="text-right text-xs">
            <div className="font-mono font-bold">
              {purchase.invoice_number}
            </div>
            <div>{formatDate(purchase.purchase_date)}</div>
          </div>
        </div>
      </div>

      {/* ── Details grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Supplier */}
        <ClayCard padding="lg" className="space-y-3">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground font-medium">
            <Truck className="h-3.5 w-3.5" />
            Supplier
          </div>
          <div>
            <div className="text-base font-semibold text-foreground">
              {purchase.supplier_name ?? "—"}
            </div>
          </div>
        </ClayCard>

        {/* Invoice info */}
        <ClayCard padding="lg" className="space-y-3">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground font-medium">
            <FileText className="h-3.5 w-3.5" />
            Invoice
          </div>
          <div className="space-y-1">
            <div className="text-base font-semibold font-mono text-foreground">
              {purchase.invoice_number}
            </div>
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {formatDate(purchase.purchase_date)}
            </div>
          </div>
        </ClayCard>

        {/* Payment summary */}
        <ClayCard padding="lg" className="space-y-3">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground font-medium">
            <IndianRupee className="h-3.5 w-3.5" />
            Payment
          </div>
          <div className="space-y-1">
            <div className="text-base font-semibold tabular-nums text-primary">
              {formatCurrency(purchase.grand_total)}
            </div>
            {purchase.payment_method && (
              <div className="text-xs text-muted-foreground">
                via {purchase.payment_method}
              </div>
            )}
          </div>
        </ClayCard>
      </div>

      {/* ── Items table ── */}
      <ClayCard padding="none" className="overflow-hidden">
        <div className="px-6 py-4 border-b border-white/5 flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-primary/15 border border-primary/25 flex items-center justify-center">
            <Package className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground">Items</h2>
            <p className="text-xs text-muted-foreground">
              {purchase.items.length} product
              {purchase.items.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-white/5 hover:bg-transparent">
                <TableHead className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
                  Product
                </TableHead>
                <TableHead className="text-xs uppercase tracking-wider text-muted-foreground font-medium text-right w-20">
                  Qty
                </TableHead>
                <TableHead className="text-xs uppercase tracking-wider text-muted-foreground font-medium text-right w-28">
                  Price
                </TableHead>
                <TableHead className="text-xs uppercase tracking-wider text-muted-foreground font-medium text-right w-20 hidden md:table-cell">
                  GST
                </TableHead>
                <TableHead className="text-xs uppercase tracking-wider text-muted-foreground font-medium text-right w-24 hidden md:table-cell">
                  Disc
                </TableHead>
                <TableHead className="text-xs uppercase tracking-wider text-muted-foreground font-medium text-right w-32">
                  Total
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {purchase.items.map((item) => (
                <TableRow key={item.id} className="border-white/5">
                  <TableCell className="py-3">
                    <div className="font-medium text-foreground">
                      {item.product_name}
                    </div>
                    <div className="text-xs text-muted-foreground font-mono mt-0.5">
                      {item.product_sku}
                    </div>
                  </TableCell>
                  <TableCell className="py-3 text-right tabular-nums text-foreground">
                    {item.quantity}
                  </TableCell>
                  <TableCell className="py-3 text-right tabular-nums text-foreground">
                    {formatCurrency(item.unit_price)}
                  </TableCell>
                  <TableCell className="py-3 text-right tabular-nums text-muted-foreground hidden md:table-cell">
                    {item.gst_percentage}%
                  </TableCell>
                  <TableCell className="py-3 text-right tabular-nums text-muted-foreground hidden md:table-cell">
                    {item.discount > 0 ? formatCurrency(item.discount) : "—"}
                  </TableCell>
                  <TableCell className="py-3 text-right tabular-nums font-medium text-primary">
                    {formatCurrency(item.line_total)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </ClayCard>

      {/* ── Totals ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Notes */}
        <ClayCard padding="lg" className="lg:col-span-2 space-y-3">
          <div className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
            Notes
          </div>
          <p className="text-sm text-foreground/90 whitespace-pre-wrap">
            {purchase.notes || "No notes for this purchase."}
          </p>
        </ClayCard>

        {/* Summary */}
        <ClayCard padding="lg" className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="tabular-nums text-foreground">
              {formatCurrency(purchase.subtotal)}
            </span>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Discount</span>
            <span className="tabular-nums text-foreground">
              − {formatCurrency(purchase.discount)}
            </span>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">GST</span>
            <span className="tabular-nums text-foreground">
              + {formatCurrency(purchase.gst_amount)}
            </span>
          </div>

          <Separator className="bg-white/10 my-1" />

          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-foreground">
              Grand total
            </span>
            <span className="text-xl font-semibold tabular-nums text-primary">
              {formatCurrency(purchase.grand_total)}
            </span>
          </div>

          <div className="flex items-center justify-between text-sm pt-1">
            <span className="text-muted-foreground">Paid</span>
            <span className="tabular-nums text-foreground">
              {formatCurrency(purchase.paid_amount)}
            </span>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span
              className={cn(
                "font-medium",
                purchase.due_amount > 0
                  ? "text-warning"
                  : "text-muted-foreground"
              )}
            >
              {purchase.due_amount > 0 ? "Due to supplier" : "Fully paid"}
            </span>
            <span
              className={cn(
                "tabular-nums font-medium",
                purchase.due_amount > 0 ? "text-warning" : "text-success"
              )}
            >
              {formatCurrency(purchase.due_amount)}
            </span>
          </div>
        </ClayCard>
      </div>

      {/* ── Print footer ── */}
      <div className="hidden print:block text-center text-xs pt-4 border-t border-black/20 mt-4">
        <p>Thank you for your business.</p>
        <p className="mt-1">Computer-generated purchase record.</p>
      </div>

      {/* ── Actions ── */}
      <div className="flex items-center justify-end gap-2 no-print">
        <Link
  href="/purchases"
  style={{
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    height: "36px",
    padding: "0 16px",
    borderRadius: "8px",
    border: "none",
    background: "#0B1220",
    color: "#F5EFE0",
    fontSize: "13px",
    fontWeight: 500,
    textDecoration: "none",
    transition: "background 0.2s ease",
  }}
  onMouseEnter={(e) => {
    e.currentTarget.style.background = "#1a2333";
  }}
  onMouseLeave={(e) => {
    e.currentTarget.style.background = "#0B1220";
  }}
>
  <ArrowLeft
    style={{ width: "14px", height: "14px", marginRight: "6px" }}
  />
  Back to purchases
</Link>
      </div>
    </div>
  );
}