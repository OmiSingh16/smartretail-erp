import { ClayCard } from "@/components/shared/clay-card";
import { splitCurrency } from "@/lib/utils/currency";
import {
  TrendingUp,
  Package,
  AlertTriangle,
  IndianRupee,
} from "lucide-react";
import { cn } from "@/lib/utils";

const KPIS = [
  {
    label: "Today's Sales",
    value: 82450,
    icon: IndianRupee,
    trend: "+12%",
    isCount: false,
  },
  {
    label: "Today's Purchases",
    value: 35000,
    icon: Package,
    trend: "+4%",
    isCount: false,
  },
  {
    label: "Estimated Profit",
    value: 12680,
    icon: TrendingUp,
    trend: "+18%",
    isCount: false,
  },
  {
    label: "Low Stock Items",
    value: 17,
    icon: AlertTriangle,
    trend: "—",
    isCount: true,
  },
];

export default function DashboardPage() {
  return (
    <div className="space-y-4 animate-fade-in">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Overview of your store today.
        </p>
      </div>

      {/* KPI grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {KPIS.map((kpi) => {
          const Icon = kpi.icon;
          const { symbol, value } = splitCurrency(kpi.value);

          return (
            <div
              key={kpi.label}
              className={cn(
                "clay clay-hover-invert",
                "flex flex-col gap-3 p-6 rounded-2xl"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider text-muted-foreground">
                  {kpi.label}
                </span>
                <div className="kpi-icon-box h-8 w-8 rounded-lg bg-primary/15 border border-primary/25 flex items-center justify-center transition-colors">
  <Icon className="kpi-icon h-4 w-4 text-primary transition-colors" />
</div>
              </div>

              <div className="text-2xl font-semibold tabular-nums transition-colors">
                {kpi.isCount ? (
                  kpi.value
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
                <span className="text-success font-medium transition-colors">
                  {kpi.trend}
                </span>{" "}
                vs yesterday
              </div>
            </div>
          );
        })}
      </div>

      {/* Placeholder for charts */}
      <ClayCard className="h-80 flex items-center justify-center">
        <p className="text-muted-foreground text-sm">
          Charts coming in Phase 2 — Recharts Sales Overview
        </p>
      </ClayCard>
    </div>
  );
}