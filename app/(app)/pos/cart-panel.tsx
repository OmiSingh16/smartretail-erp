"use client";

import { ShoppingCart, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils/currency";
import { cn } from "@/lib/utils";
import type { CustomerOption } from "./actions";
import type { CartLineDraft } from "./cart-item-row";
import { CartItemRow } from "./cart-item-row";
import { PaymentPanel } from "./payment-panel";

interface CartPanelProps {
  lines: CartLineDraft[];
  lineTotals: Record<string, number>;
  customers: CustomerOption[];
  customerId: string;
  subtotal: number;
  discount: number;
  gst: number;
  grandTotal: number;
  paidAmount: string;
  paymentMethod: string;
  submitting: boolean;
  onCustomerChange: (id: string) => void;
  onUpdateQty: (uid: string, qty: number) => void;
  onUpdateDiscount: (uid: string, discount: number) => void;
  onRemoveLine: (uid: string) => void;
  onClear: () => void;
  onPaidChange: (v: string) => void;
  onMethodChange: (v: string) => void;
  onSubmit: () => void;
}

export function CartPanel({
  lines,
  lineTotals,
  customers,
  customerId,
  subtotal,
  discount,
  gst,
  grandTotal,
  paidAmount,
  paymentMethod,
  submitting,
  onCustomerChange,
  onUpdateQty,
  onUpdateDiscount,
  onRemoveLine,
  onClear,
  onPaidChange,
  onMethodChange,
  onSubmit,
}: CartPanelProps) {
  const isEmpty = lines.length === 0;
  const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0);
  const paid = parseFloat(paidAmount) || 0;
  const canSubmit =
    !isEmpty && !submitting && paid <= grandTotal && grandTotal > 0;

  return (
    <div className="clay rounded-2xl flex flex-col h-[calc(100vh-180px)] lg:h-[calc(100vh-140px)]">
      {/* Header */}
      <div className="p-4 border-b border-white/5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-primary/15 border border-primary/25 flex items-center justify-center">
            <ShoppingCart className="h-4 w-4 text-primary" />
          </div>
          <div>
            <div className="text-sm font-semibold text-foreground">
              Cart
            </div>
            <div className="text-[10px] text-muted-foreground">
              {isEmpty
                ? "No items"
                : `${itemCount} item${itemCount === 1 ? "" : "s"}`}
            </div>
          </div>
        </div>

        {!isEmpty && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClear}
            className="h-8 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-3.5 w-3.5 mr-1" />
            Clear
          </Button>
        )}
      </div>

      {/* Customer */}
      <div className="p-4 border-b border-white/5 shrink-0">
        <Select
          value={customerId || "walkin"}
          onValueChange={(v) => onCustomerChange(!v || v === "walkin" ? "" : v)}
        >
          <SelectTrigger className="clay-subtle h-10 border-0 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="clay-strong border-white/10 max-h-[300px]">
            <SelectItem value="walkin">
              <div className="flex flex-col items-start">
                <span className="text-sm">Walk-in customer</span>
                <span className="text-[10px] text-muted-foreground">
                  No customer record
                </span>
              </div>
            </SelectItem>
            {customers.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                <div className="flex flex-col items-start">
                  <span className="text-sm">{c.name}</span>
                  <span className="text-[10px] text-muted-foreground">
                    {c.phone}
                  </span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Cart items — scrollable */}
      <div className="flex-1 overflow-y-auto min-h-0 px-4">
        {isEmpty ? (
          <div className="h-full flex flex-col items-center justify-center text-center">
            <div className="h-14 w-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-3">
              <ShoppingCart className="h-6 w-6 text-primary" />
            </div>
            <p className="text-sm font-medium text-foreground">
              Cart is empty
            </p>
            <p className="text-xs text-muted-foreground mt-1 max-w-[200px]">
              Click a product on the left to add it to the cart.
            </p>
          </div>
        ) : (
          lines.map((line) => (
            <CartItemRow
              key={line.uid}
              line={line}
              lineTotal={lineTotals[line.uid] ?? 0}
              onUpdateQty={onUpdateQty}
              onUpdateDiscount={onUpdateDiscount}
              onRemove={onRemoveLine}
            />
          ))
        )}
      </div>

      {/* Footer — totals + payment + submit */}
      {!isEmpty && (
        <div className="border-t border-white/5 p-4 space-y-4 shrink-0">
          {/* Totals */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="tabular-nums text-foreground">
                {formatCurrency(subtotal)}
              </span>
            </div>
            {discount > 0 && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Discount</span>
                <span className="tabular-nums text-foreground">
                  − {formatCurrency(discount)}
                </span>
              </div>
            )}
            {gst > 0 && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">GST</span>
                <span className="tabular-nums text-foreground">
                  + {formatCurrency(gst)}
                </span>
              </div>
            )}

            <Separator className="bg-white/10 my-2" />

            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-foreground">
                Grand Total
              </span>
              <span className="text-xl font-semibold tabular-nums text-primary">
                {formatCurrency(grandTotal)}
              </span>
            </div>
          </div>

          <Separator className="bg-white/5" />

          {/* Payment */}
          <PaymentPanel
            grandTotal={grandTotal}
            paidAmount={paidAmount}
            paymentMethod={paymentMethod}
            onPaidChange={onPaidChange}
            onMethodChange={onMethodChange}
            hasCustomer={!!customerId}
          />

          {/* Submit */}
          <Button
            onClick={onSubmit}
            disabled={!canSubmit}
            className={cn(
              "w-full h-12 text-base font-semibold glow-gold-sm",
              !canSubmit && "opacity-50"
            )}
          >
            {submitting ? (
              "Generating invoice..."
            ) : (
              <>Generate Invoice · {formatCurrency(grandTotal)}</>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}