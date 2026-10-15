import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ClayCard } from "@/components/shared/clay-card";
import { getDashboardDataAction } from "./actions";
import { DashboardKPIs } from "./dashboard-kpis";
import { LowStockTable } from "./low-stock-table";

export async function DashboardList() {
  // ⭐ Force request-time rendering
  await connection();

  const result = await getDashboardDataAction();

  if (!result.success) {
    return (
      <div className="clay rounded-2xl">
        <EmptyState
          icon={AlertCircle}
          title="Could not load dashboard"
          description={result.error}
        />
      </div>
    );
  }

  const { kpis, lowStockProducts } = result.data;

  return (
    <div className="space-y-4">
      {/* KPI cards */}
      <DashboardKPIs kpis={kpis} />

      {/* Chart placeholder */}
      <ClayCard className="h-80 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="h-12 w-12 rounded-2xl bg-primary/15 border border-primary/25 flex items-center justify-center mx-auto glow-gold-sm">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-primary"
            >
              <path d="M3 3v16a2 2 0 0 0 2 2h16" />
              <path d="m19 9-5 5-4-4-3 3" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">
              Sales Overview
            </p>
            <p className="text-xs text-muted-foreground">
              Charts coming in Phase 6 — Recharts integration
            </p>
          </div>
        </div>
      </ClayCard>

      {/* Low stock table */}
      <LowStockTable products={lowStockProducts} />
    </div>
  );
}