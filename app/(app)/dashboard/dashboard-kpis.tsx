"use client";

import {
  Package,
  AlertTriangle,
  XCircle,
  IndianRupee,
  TrendingUp,
} from "lucide-react";
import { splitCurrency } from "@/lib/utils/currency";
import type { DashboardKPIs as KPIsType } from "./actions";

interface DashboardKPIsProps {
  kpis: KPIsType;
}

export function DashboardKPIs({ kpis }: DashboardKPIsProps) {
  const items = [
    {
      label: "Total Products",
      value: kpis.totalProducts,
      sub: `${kpis.activeProducts} active`,
      icon: Package,
      isCount: true,
    },
    {
      label: "Low Stock Items",
      value: kpis.lowStockItems,
      sub: "below minimum",
      icon: AlertTriangle,
      isCount: true,
      tone: kpis.lowStockItems > 0 ? "warning" : "default",
    },
    {
      label: "Out of Stock",
      value: kpis.outOfStockItems,
      sub: "need restock",
      icon: XCircle,
      isCount: true,
      tone: kpis.outOfStockItems > 0 ? "danger" : "default",
    },
    {
      label: "Inventory Value",
      value: kpis.inventoryValue,
      sub: "at cost price",
      icon: IndianRupee,
      isCount: false,
      tone: "gold",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map((item) => {
        const Icon = item.icon;
        const { symbol, value } = splitCurrency(item.value);

        const iconBoxClass =
          item.tone === "warning"
            ? "bg-warning/15 border-warning/25"
            : item.tone === "danger"
            ? "bg-destructive/15 border-destructive/25"
            : "bg-primary/15 border-primary/25";

        const iconClass =
          item.tone === "warning"
            ? "text-warning"
            : item.tone === "danger"
            ? "text-destructive"
            : "text-primary";

        return (
          <div
            key={item.label}
            className="clay clay-hover-invert flex flex-col gap-3 p-6 rounded-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-muted-foreground">
                {item.label}
              </span>
              <div
                className={`kpi-icon-box h-8 w-8 rounded-lg ${iconBoxClass} flex items-center justify-center transition-colors`}
              >
                <Icon className={`kpi-icon h-4 w-4 ${iconClass} transition-colors`} />
              </div>
            </div>

            <div className="text-2xl font-semibold tabular-nums transition-colors">
              {item.isCount ? (
                item.value
              ) : (
                <>
                  <span className="text-primary transition-colors">
                    {symbol}
                  </span>
                  <span className="text-foreground transition-colors">
                    {value}
                  </span>
                </>
              )}
            </div>

            <div className="text-xs text-muted-foreground transition-colors">
              {item.sub}
            </div>
          </div>
        );
      })}
    </div>
  );
}