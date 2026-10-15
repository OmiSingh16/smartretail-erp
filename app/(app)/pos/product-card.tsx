"use client";

import { Package, AlertTriangle } from "lucide-react";
import { formatCurrency } from "@/lib/utils/currency";
import { cn } from "@/lib/utils";
import type { ProductForPOS } from "./actions";

interface ProductCardProps {
  product: ProductForPOS;
  /** Quantity already in cart (for stock check) */
  inCart: number;
  onAdd: (product: ProductForPOS) => void;
}

export function ProductCard({ product, inCart, onAdd }: ProductCardProps) {
  const available = product.current_stock - inCart;
  const outOfStock = product.current_stock === 0;
  const notEnough = available <= 0 && !outOfStock;
  const disabled = outOfStock || notEnough;
  const lowStock = product.current_stock <= product.minimum_stock;

  return (
    <button
      type="button"
      onClick={() => !disabled && onAdd(product)}
      disabled={disabled}
      className={cn(
        "clay clay-hover group flex flex-col text-left p-3 rounded-xl transition-all relative overflow-hidden",
        disabled && "opacity-40 cursor-not-allowed",
        !disabled && "cursor-pointer"
      )}
    >
      {/* Low stock indicator */}
      {lowStock && !outOfStock && (
        <div className="absolute top-2 right-2">
          <AlertTriangle className="h-3.5 w-3.5 text-warning" />
        </div>
      )}

      {/* Icon box */}
      <div className="h-10 w-10 rounded-lg bg-primary/15 border border-primary/25 flex items-center justify-center mb-3 shrink-0">
        <Package className="h-4 w-4 text-primary" />
      </div>

      {/* Name + SKU */}
      <div className="flex-1 min-h-0">
        <div className="text-sm font-medium text-foreground line-clamp-2 leading-snug">
          {product.name}
        </div>
        <div className="text-[10px] text-muted-foreground font-mono mt-1 truncate">
          {product.sku}
        </div>
      </div>

      {/* Price + Stock */}
      <div className="flex items-end justify-between mt-3 gap-2">
        <div>
          <div className="text-sm font-semibold tabular-nums text-primary">
            {formatCurrency(product.selling_price)}
          </div>
          <div className="text-[10px] text-muted-foreground mt-0.5">
            GST {product.gst_percentage}%
          </div>
        </div>

        <div
          className={cn(
            "text-[10px] tabular-nums px-1.5 py-0.5 rounded-md border font-medium",
            outOfStock
              ? "border-destructive/30 bg-destructive/10 text-destructive"
              : lowStock
              ? "border-warning/30 bg-warning/10 text-warning"
              : "border-success/30 bg-success/10 text-success"
          )}
        >
          {outOfStock ? "Out" : `${product.current_stock} in stock`}
        </div>
      </div>

      {inCart > 0 && (
        <div className="absolute top-0 left-0 w-full h-0.5 bg-primary" />
      )}
    </button>
  );
}