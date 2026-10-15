"use client";

import { IndianRupee } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/currency";

interface PaymentPanelProps {
  grandTotal: number;
  paidAmount: string;
  paymentMethod: string;
  onPaidChange: (v: string) => void;
  onMethodChange: (v: string) => void;
  /** Whether customer is selected (required for credit) */
  hasCustomer: boolean;
}

const PAYMENT_METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "UPI", label: "UPI" },
  { value: "CARD", label: "Card" },
  { value: "BANK_TRANSFER", label: "Bank transfer" },
  { value: "CREDIT", label: "Credit (pay later)" },
];

export function PaymentPanel({
  grandTotal,
  paidAmount,
  paymentMethod,
  onPaidChange,
  onMethodChange,
  hasCustomer,
}: PaymentPanelProps) {
  const paid = parseFloat(paidAmount) || 0;
  const due = Math.max(0, grandTotal - paid);
  const isCredit = paymentMethod === "CREDIT";

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground font-medium">
        <IndianRupee className="h-3.5 w-3.5" />
        Payment
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="pos-method">Method</Label>
          <Select
            value={paymentMethod}
            onValueChange={(v) => {
              if (!v) return;
              onMethodChange(v);
              if (v === "CREDIT") {
                onPaidChange("0");
              } else {
                onPaidChange(String(grandTotal));
              }
            }}
          >
            <SelectTrigger className="clay-subtle h-10 border-0 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="clay-strong border-white/10">
              {PAYMENT_METHODS.map((m) => (
                <SelectItem
                  key={m.value}
                  value={m.value}
                  disabled={m.value === "CREDIT" && !hasCustomer}
                >
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pos-paid">Paid amount</Label>
          <Input
            id="pos-paid"
            type="number"
            min="0"
            step="0.01"
            value={paidAmount}
            onChange={(e) => onPaidChange(e.target.value)}
            className={cn(
              "clay-subtle h-10 border-0 tabular-nums text-sm",
              paid > grandTotal && "ring-1 ring-destructive"
            )}
          />
        </div>
      </div>

      {isCredit && !hasCustomer && (
        <p className="text-xs text-warning">
          Credit sales require a registered customer. Select one or switch to Cash.
        </p>
      )}

      {paid > grandTotal && (
        <p className="text-xs text-destructive">
          Paid amount cannot exceed grand total.
        </p>
      )}

      {due > 0 && (
        <p className="text-xs text-warning">
          Due amount: <span className="font-semibold tabular-nums">{formatCurrency(due)}</span>
        </p>
      )}
    </div>
  );
}