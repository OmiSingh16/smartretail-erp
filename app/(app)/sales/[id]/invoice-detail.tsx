"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Clock,
  Receipt,
} from "lucide-react";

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
import type { SaleDetail, ShopDetails } from "../../pos/actions";
import { InvoicePrintButton } from "./invoice-print-button";

interface InvoiceDetailProps {
  sale: SaleDetail;
  shop: ShopDetails;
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

function numberToWords(n: number): string {
  // Simple English number-to-words for invoice footer
  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
    "Seventeen", "Eighteen", "Nineteen",
  ];
  const tens = [
    "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy",
    "Eighty", "Ninety",
  ];

  function twoDigits(num: number): string {
    if (num < 20) return ones[num];
    return tens[Math.floor(num / 10)] + (num % 10 ? " " + ones[num % 10] : "");
  }

  function threeDigits(num: number): string {
    if (num < 100) return twoDigits(num);
    return ones[Math.floor(num / 100)] + " Hundred" + (num % 100 ? " " + twoDigits(num % 100) : "");
  }

  if (n === 0) return "Zero";

  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;

  const parts: string[] = [];
  if (crore > 0) parts.push(twoDigits(crore) + " Crore");
  if (lakh > 0) parts.push(twoDigits(lakh) + " Lakh");
  if (thousand > 0) parts.push(twoDigits(thousand) + " Thousand");
  if (rest > 0) parts.push(threeDigits(rest));

  return parts.join(" ");
}

export function InvoiceDetail({ sale, shop }: InvoiceDetailProps) {
  const router = useRouter();

  const amountInWords = (() => {
    const rupees = Math.floor(sale.grand_total);
    const paise = Math.round((sale.grand_total - rupees) * 100);
    let words = numberToWords(rupees) + " Rupees";
    if (paise > 0) words += " and " + numberToWords(paise) + " Paise";
    return words + " Only";
  })();

  return (
    <div className="space-y-4 animate-fade-in">
      {/* ── Actions bar (hidden on print) ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/sales")}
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
            aria-label="Back to sales"
          >
            <ArrowLeft style={{ width: "16px", height: "16px" }} stroke="#F5EFE0" />
          </button>
          <div>
            <h1 className="text-xl font-semibold tracking-tight font-mono">
              {sale.invoice_number}
            </h1>
            <p className="text-xs text-muted-foreground">
              {formatDate(sale.sale_date)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <PaymentStatusBadge status={sale.payment_status} />
          <InvoicePrintButton />
        </div>
      </div>

      {/* ═══════════════════════════════════════════════
         INVOICE — This is what gets printed
         ═══════════════════════════════════════════════ */}
      <div className="clay rounded-2xl p-6 md:p-8 invoice-container">
        {/* ── Header: shop + invoice meta ── */}
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 pb-6 border-b border-white/10">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <div className="h-11 w-11 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center">
                <span className="text-primary font-semibold text-sm">SR</span>
              </div>
              <div>
                <div className="text-lg font-semibold text-foreground">
                  {shop.name}
                </div>
                <div className="text-xs text-muted-foreground">
                  Tax Invoice
                </div>
              </div>
            </div>
            <div className="text-xs text-muted-foreground space-y-0.5">
              {shop.address && <div>{shop.address}</div>}
              {shop.phone && <div>Phone: {shop.phone}</div>}
              {shop.email && <div>Email: {shop.email}</div>}
              {shop.gstin && (
                <div className="font-mono">
                  <span className="font-medium">GSTIN:</span> {shop.gstin}
                </div>
              )}
            </div>
          </div>

          <div className="text-left md:text-right">
            <div className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-1">
              Invoice
            </div>
            <div className="text-base font-semibold font-mono text-foreground">
              {sale.invoice_number}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Date: {formatDate(sale.sale_date)}
            </div>
            {sale.payment_method && (
              <div className="text-xs text-muted-foreground mt-0.5">
                Method: {sale.payment_method}
              </div>
            )}
          </div>
        </div>

        {/* ── Customer block ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-6 border-b border-white/10">
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-2">
              Bill To
            </div>
            {sale.customer_id ? (
              <div>
                <div className="text-sm font-semibold text-foreground">
                  {sale.customer_name}
                </div>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground italic">
                Walk-in Customer
              </div>
            )}
          </div>

          <div className="md:text-right">
            <div className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-2">
              Payment Status
            </div>
            <PaymentStatusBadge status={sale.payment_status} />
          </div>
        </div>

        {/* ── Items table ── */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-white/5 hover:bg-transparent">
                <TableHead className="text-xs uppercase tracking-wider text-muted-foreground font-medium w-8">
                  #
                </TableHead>
                <TableHead className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
                  Item
                </TableHead>
                <TableHead className="text-xs uppercase tracking-wider text-muted-foreground font-medium text-right w-16">
                  Qty
                </TableHead>
                <TableHead className="text-xs uppercase tracking-wider text-muted-foreground font-medium text-right w-24 hidden sm:table-cell">
                  Rate
                </TableHead>
                <TableHead className="text-xs uppercase tracking-wider text-muted-foreground font-medium text-right w-16 hidden md:table-cell">
                  GST
                </TableHead>
                <TableHead className="text-xs uppercase tracking-wider text-muted-foreground font-medium text-right w-20 hidden md:table-cell">
                  Disc
                </TableHead>
                <TableHead className="text-xs uppercase tracking-wider text-muted-foreground font-medium text-right w-28">
                  Amount
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sale.items.map((item, idx) => (
                <TableRow key={item.id} className="border-white/5 hover:bg-transparent">
                  <TableCell className="py-3 text-xs text-muted-foreground tabular-nums">
                    {idx + 1}
                  </TableCell>
                  <TableCell className="py-3">
                    <div className="font-medium text-foreground text-sm">
                      {item.product_name}
                    </div>
                    <div className="text-xs text-muted-foreground font-mono mt-0.5">
                      {item.product_sku}
                    </div>
                  </TableCell>
                  <TableCell className="py-3 text-right tabular-nums text-sm text-foreground">
                    {item.quantity}
                  </TableCell>
                  <TableCell className="py-3 text-right tabular-nums text-sm text-foreground hidden sm:table-cell">
                    {formatCurrency(item.unit_price)}
                  </TableCell>
                  <TableCell className="py-3 text-right tabular-nums text-sm text-muted-foreground hidden md:table-cell">
                    {item.gst_percentage}%
                  </TableCell>
                  <TableCell className="py-3 text-right tabular-nums text-sm text-muted-foreground hidden md:table-cell">
                    {item.discount > 0 ? formatCurrency(item.discount) : "—"}
                  </TableCell>
                  <TableCell className="py-3 text-right tabular-nums font-semibold text-primary">
                    {formatCurrency(item.line_total)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* ── Totals section ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 pt-6 border-t border-white/10">
          {/* Amount in words */}
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-2">
              Amount in Words
            </div>
            <p className="text-sm text-foreground italic">
              {amountInWords}
            </p>

            {sale.notes && (
              <div className="mt-4">
                <div className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-1">
                  Notes
                </div>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {sale.notes}
                </p>
              </div>
            )}
          </div>

          {/* Summary */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="tabular-nums text-foreground">
                {formatCurrency(sale.subtotal)}
              </span>
            </div>

            {sale.discount > 0 && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Discount</span>
                <span className="tabular-nums text-foreground">
                  − {formatCurrency(sale.discount)}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">GST</span>
              <span className="tabular-nums text-foreground">
                + {formatCurrency(sale.gst_amount)}
              </span>
            </div>

            <Separator className="bg-white/10 my-2" />

            <div className="flex items-center justify-between">
              <span className="text-base font-semibold text-foreground">
                Grand Total
              </span>
              <span className="text-xl font-bold tabular-nums text-primary">
                {formatCurrency(sale.grand_total)}
              </span>
            </div>

            <div className="flex items-center justify-between text-sm pt-2">
              <span className="text-muted-foreground">Paid</span>
              <span className="tabular-nums text-foreground">
                {formatCurrency(sale.paid_amount)}
              </span>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span
                className={cn(
                  "font-medium",
                  sale.due_amount > 0 ? "text-warning" : "text-muted-foreground"
                )}
              >
                {sale.due_amount > 0 ? "Balance Due" : "Fully Paid"}
              </span>
              <span
                className={cn(
                  "tabular-nums font-semibold",
                  sale.due_amount > 0 ? "text-warning" : "text-success"
                )}
              >
                {formatCurrency(sale.due_amount)}
              </span>
            </div>
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="mt-8 pt-6 border-t border-white/10 text-center space-y-2">
          <p className="text-sm font-medium text-foreground">
            Thank you for your business!
          </p>
          <div className="text-xs text-muted-foreground space-y-0.5">
            <p>Goods once sold will not be taken back or exchanged.</p>
            <p>Warranty as per manufacturer's terms & conditions.</p>
            {shop.gstin && (
              <p>This is a computer-generated invoice. GSTIN: {shop.gstin}</p>
            )}
          </div>
        </div>
      </div>

      {/* ── Bottom actions (hidden on print) ── */}
      <div className="flex items-center justify-end gap-2 no-print">
        <Link
          href="/sales"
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
        >
          <ArrowLeft
            style={{ width: "14px", height: "14px", marginRight: "6px" }}
          />
          Back to Sales
        </Link>
      </div>
    </div>
  );
}