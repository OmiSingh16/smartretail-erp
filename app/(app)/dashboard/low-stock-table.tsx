"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { ClayCard } from "@/components/shared/clay-card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { LowStockProduct } from "./actions";

interface LowStockTableProps {
  products: LowStockProduct[];
}

export function LowStockTable({ products }: LowStockTableProps) {
  return (
    <ClayCard padding="none" className="overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            Low Stock Alerts
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Products needing restock
          </p>
        </div>
        <Link href="/products?stock=low_stock">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-xs !text-ivory hover:!text-ivory hover:bg-white/5 bg-transparent"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5 ml-1" />
          </Button>
        </Link>
      </div>

      {/* Content */}
      {products.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
          <div className="h-12 w-12 rounded-2xl bg-success/15 border border-success/25 flex items-center justify-center mb-3">
            <CheckCircle2 className="h-5 w-5 text-success" />
          </div>
          <p className="text-sm font-medium text-foreground">
            All products are well stocked
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            No items are below their minimum stock level.
          </p>
        </div>
      ) : (
        <div>
          {/* Table header */}
          <div className="grid grid-cols-[1fr_80px_80px_100px] gap-4 px-6 py-3 text-xs uppercase tracking-wider text-muted-foreground border-b border-white/5">
            <div>Product</div>
            <div className="text-right">Stock</div>
            <div className="text-right">Min</div>
            <div className="text-right">Status</div>
          </div>

          {/* Rows */}
          <div className="divide-y divide-white/5">
            {products.map((p) => {
              const isOut = p.current_stock === 0;
              const statusLabel = isOut ? "Out" : "Low";
              const statusClass = isOut
                ? "border-destructive/30 bg-destructive/10 text-destructive"
                : "border-warning/30 bg-warning/10 text-warning";

              return (
                <div
                  key={p.id}
                  className="grid grid-cols-[1fr_80px_80px_100px] gap-4 px-6 py-3 items-center hover:bg-white/[0.02] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-foreground truncate">
                      {p.name}
                    </div>
                    <div className="text-xs text-muted-foreground font-mono mt-0.5">
                      {p.sku}
                    </div>
                  </div>
                  <div className="text-right text-sm tabular-nums text-foreground">
                    {p.current_stock}
                  </div>
                  <div className="text-right text-sm tabular-nums text-muted-foreground">
                    {p.minimum_stock}
                  </div>
                  <div className="flex justify-end">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium",
                        statusClass
                      )}
                    >
                      {statusLabel}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </ClayCard>
  );
}