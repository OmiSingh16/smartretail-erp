"use client";

import { useState } from "react";
import { Package, History } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StockRow, TransactionRow } from "./inventory-actions";
import { StockTab } from "./stock-tab";
import { TransactionsTab } from "./transactions-tab";

interface InventoryTabsProps {
  stockRows: StockRow[];
  transactionRows: TransactionRow[];
}

type Tab = "stock" | "transactions";

export function InventoryTabs({
  stockRows,
  transactionRows,
}: InventoryTabsProps) {
  const [tab, setTab] = useState<Tab>("stock");

  const TABS: { key: Tab; label: string; icon: typeof Package }[] = [
    { key: "stock", label: "Stock Levels", icon: Package },
    { key: "transactions", label: "Transaction History", icon: History },
  ];

  return (
    <div className="space-y-4">
      {/* Tab selector */}
      <div className="clay rounded-2xl p-1 inline-flex gap-1">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={cn(
                "inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all",
                active
                  ? "bg-primary text-primary-foreground glow-gold-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-white/5"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === "stock" ? (
        <StockTab rows={stockRows} />
      ) : (
        <TransactionsTab rows={transactionRows} />
      )}
    </div>
  );
}