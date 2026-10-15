"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import { formatCurrency } from "@/lib/utils/currency";
import { cn } from "@/lib/utils";

export interface CartLineDraft {
  uid: string;
  productId: string;
  productName: string;
  productSku: string;
  quantity: number;
  unitPrice: number;
  gstPercentage: number;
  discount: number;
  currentStock: number;
}

interface CartItemRowProps {
  line: CartLineDraft;
  lineTotal: number;
  onUpdateQty: (uid: string, newQty: number) => void;
  onUpdateDiscount: (uid: string, newDiscount: number) => void;
  onRemove: (uid: string) => void;
}

export function CartItemRow({
  line,
  lineTotal,
  onUpdateQty,
  onUpdateDiscount,
  onRemove,
}: CartItemRowProps) {
  const canIncrease = line.quantity < line.currentStock;
  const canDecrease = line.quantity > 1;

  return (
    <div className="py-3 border-b border-white/5 last:border-b-0">
      <div className="flex items-start gap-3">
        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-foreground line-clamp-2 leading-snug">
            {line.productName}
          </div>
          <div className="text-[10px] text-muted-foreground font-mono mt-0.5">
            {line.productSku}
          </div>

          <div className="flex items-center gap-2 mt-2">
            {/* Qty controls */}
            <div className="inline-flex items-center rounded-lg border border-white/10 overflow-hidden">
              <button
                type="button"
                onClick={() => onUpdateQty(line.uid, line.quantity - 1)}
                disabled={!canDecrease}
                className={cn(
                  "h-7 w-7 flex items-center justify-center transition-colors",
                  canDecrease
                    ? "hover:bg-white/10 text-foreground"
                    : "opacity-30 cursor-not-allowed"
                )}
              >
                <Minus className="h-3 w-3" />
              </button>
              <div className="h-7 min-w-[2.5rem] flex items-center justify-center text-xs tabular-nums font-medium text-foreground border-l border-r border-white/10">
                {line.quantity}
              </div>
              <button
                type="button"
                onClick={() => onUpdateQty(line.uid, line.quantity + 1)}
                disabled={!canIncrease}
                className={cn(
                  "h-7 w-7 flex items-center justify-center transition-colors",
                  canIncrease
                    ? "hover:bg-white/10 text-foreground"
                    : "opacity-30 cursor-not-allowed"
                )}
                title={
                  !canIncrease
                    ? `Only ${line.currentStock} in stock`
                    : undefined
                }
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>

            <span className="text-[10px] text-muted-foreground">
              × {formatCurrency(line.unitPrice)}
            </span>
          </div>

          {/* Discount input */}
          <div className="flex items-center gap-2 mt-2">
            <span className="text-[10px] text-muted-foreground">Disc ₹</span>
            <input
              type="number"
              min="0"
              step="1"
              value={line.discount || ""}
              onChange={(e) =>
                onUpdateDiscount(line.uid, parseFloat(e.target.value) || 0)
              }
              placeholder="0"
              className="w-16 h-6 px-1.5 text-[11px] tabular-nums bg-white/5 border border-white/10 rounded-md text-foreground focus:outline-none focus:border-primary/40"
            />
          </div>
        </div>

        {/* Total + remove */}
        <div className="flex flex-col items-end gap-1 shrink-0">
          <div className="text-sm font-semibold tabular-nums text-primary whitespace-nowrap">
            {formatCurrency(lineTotal)}
          </div>
          <button
            type="button"
            onClick={() => onRemove(line.uid)}
            className="h-6 w-6 rounded-md hover:bg-destructive/10 flex items-center justify-center text-muted-foreground hover:text-destructive transition-colors"
            title="Remove"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
}