"use client";

import { useState, useEffect } from "react";
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Loader2,
  TrendingUp,
  TrendingDown,
  BarChart3,
} from "lucide-react";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils/currency";
import { cn } from "@/lib/utils";
import {
  getDashboardChartDataAction,
  type DashboardChartData,
} from "./actions";

interface DashboardChartsProps {
  initialData: DashboardChartData;
}

type Range = "today" | "7days" | "30days" | "month";
type ChartType = "sales" | "purchases" | "profit";

const RANGES: { key: Range; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "7days", label: "7 Days" },
  { key: "30days", label: "30 Days" },
  { key: "month", label: "This Month" },
];

export function DashboardCharts({ initialData }: DashboardChartsProps) {
  const [data, setData] = useState<DashboardChartData>(initialData);
  const [range, setRange] = useState<Range>(initialData.range);
  const [loading, setLoading] = useState(false);
  const [activeChart, setActiveChart] = useState<ChartType>("sales");

  useEffect(() => {
    if (range === initialData.range) return;

    let cancelled = false;
    setLoading(true);

    getDashboardChartDataAction(range).then((result) => {
      if (cancelled) return;
      if (result.success) setData(result.data);
      else toast.error(result.error);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range]);

  const hasData =
    data.totals.sales > 0 ||
    data.totals.purchases > 0 ||
    data.totals.profit !== 0;

  // Chart config based on active tab
  const chartConfig = {
    sales: {
      title: "Sales Overview",
      subtitle: "Daily revenue trend",
      dataKey: "sales",
      color: "#E0B973",
      gradientId: "salesGradient",
      total: data.totals.sales,
      type: "area" as const,
    },
    purchases: {
      title: "Purchase Overview",
      subtitle: "Daily purchase spend",
      dataKey: "purchases",
      color: "#7BA7E8",
      gradientId: "purchaseGradient",
      total: data.totals.purchases,
      type: "area" as const,
    },
    profit: {
      title: "Profit Trend",
      subtitle: "Revenue minus cost of goods sold",
      dataKey: "profit",
      color: data.totals.profit >= 0 ? "#7ED9A8" : "#F4A4A4",
      gradientId: "profitGradient",
      total: data.totals.profit,
      type: "line" as const,
    },
  }[activeChart];

  // Tab definitions with per-tab colors
      const tabs: {
    key: ChartType;
    label: string;
    icon: typeof TrendingUp;
    activeClass: string;
    iconClass: string;
  }[] = [
    {
      key: "sales",
      label: "Sales Overview",
      icon: TrendingUp,
      activeClass:
        "border-primary bg-[#0B1220] shadow-[0_0_16px_rgba(224,185,115,0.35)]",
      iconClass: "text-primary",
    },
    {
      key: "purchases",
      label: "Purchase Overview",
      icon: TrendingDown,
      activeClass:
        "border-info bg-[#0B1220] shadow-[0_0_16px_rgba(123,167,232,0.35)]",
      iconClass: "text-info",
    },
    {
      key: "profit",
      label: "Profit Trend",
      icon: BarChart3,
      activeClass:
        data.totals.profit >= 0
          ? "border-success bg-[#0B1220] shadow-[0_0_16px_rgba(126,217,168,0.35)]"
          : "border-warning bg-[#0B1220] shadow-[0_0_16px_rgba(244,180,109,0.35)]",
      iconClass: data.totals.profit >= 0 ? "text-success" : "text-warning",
    },
  ];

  return (
    <div className="space-y-4">
            {/* ── Chart selector: individual cards ── */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeChart === tab.key;

          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveChart(tab.key)}
              className={cn(
                "group relative flex items-center gap-2 p-2 rounded-xl transition-all text-left border",
                active
                  ? tab.activeClass
                  : "border-white/5 clay clay-hover"
              )}
            >
                            {/* Icon */}
              <div
                className={cn(
                  "h-6 w-6 sm:h-8 sm:w-8 rounded-lg flex items-center justify-center shrink-0 transition-all border",
                  active
                    ? `bg-white/[0.03] ${tab.iconClass.replace("text-", "border-")}/30`
                    : "bg-white/5 border-white/10"
                )}
              >
                <Icon
                  className={cn(
                    "h-3.5 w-3.5 sm:h-4 sm:w-4 transition-colors",
                    active ? tab.iconClass : "text-muted-foreground"
                  )}
                />
              </div>

              {/* Label */}
              <div className="flex-1 min-w-0">
                <div
                  className={cn(
                    "text-[11px] sm:text-xs font-semibold truncate leading-tight transition-colors",
                    active ? tab.iconClass : "text-foreground"
                  )}
                >
                  {tab.label.split(" ")[0]}
                </div>
                <div
                  className={cn(
                    "text-[9px] uppercase tracking-wider font-medium mt-0.5 hidden sm:block transition-colors",
                    active
                      ? `${tab.iconClass} opacity-70`
                      : "text-muted-foreground"
                  )}
                >
                  {active ? "Viewing" : "View"}
                </div>
              </div>

              {/* Active indicator dot */}
              {active && (
                <div className="h-1.5 w-1.5 rounded-full bg-current opacity-60 shrink-0" />
              )}
            </button>
          );
        })}
      </div>

      {/* ── Main chart card ── */}
      <div className="clay rounded-2xl p-5">
        {/* Header: title + range selector */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-5">
          <div className="flex items-start justify-between gap-4 lg:flex-1">
            <div>
              <div className="text-base font-semibold text-foreground">
                {chartConfig.title}
              </div>
              <div className="text-xs text-muted-foreground">
                {chartConfig.subtitle}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                Total
              </div>
              <div
                className={cn(
                  "text-xl font-semibold tabular-nums",
                  activeChart === "sales" && "text-primary",
                  activeChart === "purchases" && "text-info",
                  activeChart === "profit" &&
                    (data.totals.profit >= 0 ? "text-success" : "text-warning")
                )}
              >
                {formatCurrency(chartConfig.total)}
              </div>
            </div>
          </div>

          {/* Range selector */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setRange(r.key)}
                disabled={loading}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-medium transition-all disabled:opacity-50 border",
                  range === r.key
                    ? "bg-white/10 text-foreground border-white/15"
                    : "text-muted-foreground hover:bg-white/5 hover:text-foreground border-transparent"
                )}
              >
                {r.label}
              </button>
            ))}
            {loading && (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground ml-1" />
            )}
          </div>
        </div>

        {/* Chart */}
        {hasData ? (
          <div className="h-[340px] -ml-2">
            <ResponsiveContainer width="100%" height="100%">
              {chartConfig.type === "area" ? (
                <AreaChart
                  data={data.points}
                  margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id={chartConfig.gradientId}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor={chartConfig.color}
                        stopOpacity={0.5}
                      />
                      <stop
                        offset="100%"
                        stopColor={chartConfig.color}
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.05)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    stroke="rgba(255,255,255,0.4)"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    interval="preserveStartEnd"
                    minTickGap={30}
                  />
                  <YAxis
                    stroke="rgba(255,255,255,0.4)"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => formatShortCurrency(v)}
                    width={55}
                  />
                  <Tooltip
                    content={<CustomTooltip />}
                    cursor={{
                      stroke: chartConfig.color,
                      strokeWidth: 1,
                      strokeDasharray: "3 3",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey={chartConfig.dataKey}
                    stroke={chartConfig.color}
                    strokeWidth={2}
                    fill={`url(#${chartConfig.gradientId})`}
                  />
                </AreaChart>
              ) : (
                <LineChart
                  data={data.points}
                  margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.05)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    stroke="rgba(255,255,255,0.4)"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    interval="preserveStartEnd"
                    minTickGap={30}
                  />
                  <YAxis
                    stroke="rgba(255,255,255,0.4)"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => formatShortCurrency(v)}
                    width={55}
                  />
                  <Tooltip
                    content={<CustomTooltip />}
                    cursor={{
                      stroke: chartConfig.color,
                      strokeWidth: 1,
                      strokeDasharray: "3 3",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey={chartConfig.dataKey}
                    stroke={chartConfig.color}
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: chartConfig.color }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-[340px] flex items-center justify-center text-center">
            <div>
              <p className="text-sm text-muted-foreground">
                No data for this period
              </p>
              <p className="text-xs text-muted-foreground/70 mt-1">
                Make a sale or purchase to see trends.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────
// CUSTOM TOOLTIP
// ────────────────────────────────────────────────────────────
function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="clay-strong rounded-xl p-3 border border-white/10 shadow-2xl">
      <div className="text-xs text-muted-foreground mb-2 font-medium">
        {label}
      </div>
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2 text-xs">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-muted-foreground capitalize">
            {entry.name}:
          </span>
          <span className="text-foreground font-medium tabular-nums">
            {formatCurrency(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

// ────────────────────────────────────────────────────────────
// HELPERS
// ────────────────────────────────────────────────────────────
function formatShortCurrency(v: number): string {
  const abs = Math.abs(v);
  if (abs >= 10000000) return `₹${(v / 10000000).toFixed(1)}Cr`;
  if (abs >= 100000) return `₹${(v / 100000).toFixed(1)}L`;
  if (abs >= 1000) return `₹${(v / 1000).toFixed(1)}K`;
  return `₹${v}`;
}