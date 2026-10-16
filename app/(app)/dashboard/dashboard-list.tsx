import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import {
  getDashboardDataAction,
  getDashboardChartDataAction,
} from "./actions";
import { DashboardKPIs } from "./dashboard-kpis";
import { DashboardCharts } from "./dashboard-charts";
import { LowStockTable } from "./low-stock-table";

export async function DashboardList() {
  await connection();

  const [kpiResult, chartResult] = await Promise.all([
    getDashboardDataAction(),
    getDashboardChartDataAction("30days"),
  ]);

  if (!kpiResult.success) {
    return (
      <div className="clay rounded-2xl">
        <EmptyState
          icon={AlertCircle}
          title="Could not load dashboard"
          description={kpiResult.error}
        />
      </div>
    );
  }

  const { kpis, lowStockProducts } = kpiResult.data;

  // Fallback empty chart data if chart fetch failed
  const chartData = chartResult.success
    ? chartResult.data
    : {
        points: [],
        range: "30days" as const,
        fromDate: "",
        toDate: "",
        totals: { sales: 0, purchases: 0, profit: 0 },
      };

  return (
    <div className="space-y-4">
      {/* KPI cards */}
      <DashboardKPIs kpis={kpis} />

      {/* Charts */}
      <DashboardCharts initialData={chartData} />

      {/* Low stock table */}
      <LowStockTable products={lowStockProducts} />
    </div>
  );
}