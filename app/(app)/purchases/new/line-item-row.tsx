"use client";

import { Trash2, Package } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/currency";
import type { ProductOption } from "../actions";

export interface LineItemDraft {
  /** Local-only id for React keys and removal */
  uid: string;
  productId: string;
  quantity: string;
  unitPrice: string;
  gstPercentage: string;
  discount: string;
}

interface LineItemRowProps {
  item: LineItemDraft;
  products: ProductOption[];
  /** Product IDs already used in other rows — disable those */
  usedProductIds: string[];
  onChange: (uid: string, patch: Partial<LineItemDraft>) => void;
  onRemove: (uid: string) => void;
  /** Only show remove when > 1 row */
  canRemove: boolean;
  /** Computed line total (₹) */
  lineTotal: number;
  /** Field errors from parent */
  errors?: {
    productId?: string;
    quantity?: string;
    unitPrice?: string;
    gstPercentage?: string;
    discount?: string;
  };
}

export function LineItemRow({
  item,
  products,
  usedProductIds,
  onChange,
  onRemove,
  canRemove,
  lineTotal,
  errors,
}: LineItemRowProps) {
  const selectedProduct = products.find((p) => p.id === item.productId);

  // When product is selected, autofill price + GST if empty
  const handleProductChange = (productId: string | null) => {
    if (!productId) return;
    const p = products.find((x) => x.id === productId);
    if (!p) return;

    const patch: Partial<LineItemDraft> = { productId };
    // Only auto-fill when the price field is empty (respect manual edits)
    if (!item.unitPrice) {
      patch.unitPrice = String(p.purchase_price);
    }
    if (!item.gstPercentage) {
      patch.gstPercentage = String(p.gst_percentage);
    }
    onChange(item.uid, patch);
  };

  return (
    <div className="grid grid-cols-12 gap-2 items-start py-2">
      {/* Product select */}
      <div className="col-span-12 md:col-span-4 space-y-1">
        <Select
          value={item.productId || "none"}
          onValueChange={(v) => handleProductChange(v === "none" ? "" : v)}
        >
          <SelectTrigger
            className={cn(
              "clay-subtle h-10 border-0 text-sm",
              errors?.productId && "ring-1 ring-destructive"
            )}
          >
            <SelectValue placeholder="Select product">
              {selectedProduct ? (
                <span className="flex items-center gap-2 truncate">
                  <Package className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span className="truncate">{selectedProduct.name}</span>
                </span>
              ) : (
                "Select product"
              )}
            </SelectValue>
          </SelectTrigger>
          <SelectContent className="clay-strong border-white/10 max-h-[300px]">
            {products.map((p) => {
              const isUsed = usedProductIds.includes(p.id) && p.id !== item.productId;
              return (
                <SelectItem key={p.id} value={p.id} disabled={isUsed}>
                  <div className="flex flex-col items-start">
                    <span className="text-sm">{p.name}</span>
                    <span className="text-xs text-muted-foreground font-mono">
                      {p.sku}
                    </span>
                  </div>
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
        {errors?.productId && (
          <p className="text-[11px] text-destructive">{errors.productId}</p>
        )}
      </div>

      {/* Qty */}
      <div className="col-span-4 md:col-span-2 space-y-1">
        <Input
          type="number"
          min="1"
          step="1"
          placeholder="Qty"
          value={item.quantity}
          onChange={(e) => onChange(item.uid, { quantity: e.target.value })}
          className={cn(
            "clay-subtle h-10 border-0 tabular-nums text-sm",
            errors?.quantity && "ring-1 ring-destructive"
          )}
        />
        {errors?.quantity && (
          <p className="text-[11px] text-destructive">{errors.quantity}</p>
        )}
      </div>

      {/* Price */}
      <div className="col-span-4 md:col-span-2 space-y-1">
        <Input
          type="number"
          min="0"
          step="0.01"
          placeholder="Price"
          value={item.unitPrice}
          onChange={(e) => onChange(item.uid, { unitPrice: e.target.value })}
          className={cn(
            "clay-subtle h-10 border-0 tabular-nums text-sm",
            errors?.unitPrice && "ring-1 ring-destructive"
          )}
        />
        {errors?.unitPrice && (
          <p className="text-[11px] text-destructive">{errors.unitPrice}</p>
        )}
      </div>

      {/* GST % */}
      <div className="col-span-4 md:col-span-1 space-y-1">
        <Input
          type="number"
          min="0"
          max="100"
          step="0.01"
          placeholder="GST"
          value={item.gstPercentage}
          onChange={(e) =>
            onChange(item.uid, { gstPercentage: e.target.value })
          }
          className={cn(
            "clay-subtle h-10 border-0 tabular-nums text-sm",
            errors?.gstPercentage && "ring-1 ring-destructive"
          )}
        />
        {errors?.gstPercentage && (
          <p className="text-[11px] text-destructive">
            {errors.gstPercentage}
          </p>
        )}
      </div>

      {/* Discount */}
      <div className="col-span-6 md:col-span-1 space-y-1">
        <Input
          type="number"
          min="0"
          step="0.01"
          placeholder="Disc"
          value={item.discount}
          onChange={(e) => onChange(item.uid, { discount: e.target.value })}
          className={cn(
            "clay-subtle h-10 border-0 tabular-nums text-sm",
            errors?.discount && "ring-1 ring-destructive"
          )}
        />
        {errors?.discount && (
          <p className="text-[11px] text-destructive">{errors.discount}</p>
        )}
      </div>

      {/* Line total */}
      <div className="col-span-4 md:col-span-1 h-10 flex items-center justify-end">
        <span className="text-sm font-medium tabular-nums text-primary whitespace-nowrap">
          {formatCurrency(lineTotal)}
        </span>
      </div>

      {/* Remove */}
      <div className="col-span-2 md:col-span-1 h-10 flex items-center justify-end">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => onRemove(item.uid)}
          disabled={!canRemove}
          className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 disabled:opacity-30"
          title="Remove item"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}