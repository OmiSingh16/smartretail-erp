"use server";

import { createClient } from "@/lib/supabase/server";

// ────────────────────────────────────────────────────────────
// TYPES
// ────────────────────────────────────────────────────────────
export type DashboardKPIs = {
  totalProducts: number;
  activeProducts: number;
  lowStockItems: number;
  outOfStockItems: number;
  inventoryValue: number; // ₹ sum of (current_stock × purchase_price)
  potentialRevenue: number; // ₹ sum of (current_stock × selling_price)
};

export type LowStockProduct = {
  id: string;
  name: string;
  sku: string;
  current_stock: number;
  minimum_stock: number;
};

export type DashboardData = {
  kpis: DashboardKPIs;
  lowStockProducts: LowStockProduct[];
};

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

  function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

// ────────────────────────────────────────────────────────────
// HELPER
// ────────────────────────────────────────────────────────────
async function getAuthContext() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Not authenticated" as const, supabase: null, shopId: null };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("shop_id, is_active")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return { error: "Profile not found" as const, supabase: null, shopId: null };
  }

  return { error: null, supabase, shopId: profile.shop_id };
}

// ────────────────────────────────────────────────────────────
// FETCH DASHBOARD DATA
// ────────────────────────────────────────────────────────────
export async function getDashboardDataAction(): Promise<
  ActionResult<DashboardData>
> {
  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  // Fetch all products for this shop (single query, then aggregate in JS —
  // fine for V1; for shops with 10k+ products we'll move to SQL aggregates)
  const { data: products, error } = await supabase
    .from("products")
    .select(
      "id, name, sku, current_stock, minimum_stock, purchase_price, selling_price, is_active"
    )
    .eq("shop_id", shopId);

  if (error) {
    return { success: false, error: "Failed to load dashboard data" };
  }

  const rows = products ?? [];

  // ── Aggregate ──────────────────────────────────────────────
  const totalProducts = rows.length;

  const activeProducts = rows.filter((p) => p.is_active).length;

  const lowStockItems = rows.filter(
    (p) =>
      p.is_active &&
      p.current_stock > 0 &&
      p.current_stock <= p.minimum_stock
  ).length;

  const outOfStockItems = rows.filter(
    (p) => p.is_active && p.current_stock === 0
  ).length;

  const inventoryValue = rows.reduce(
    (sum, p) =>
      sum + Number(p.current_stock) * Number(p.purchase_price),
    0
  );

  const potentialRevenue = rows.reduce(
    (sum, p) =>
      sum + Number(p.current_stock) * Number(p.selling_price),
    0
  );

  // ── Low stock products list (for table at bottom) ──────────
  const lowStockProducts: LowStockProduct[] = rows
    .filter(
      (p) =>
        p.is_active &&
        p.current_stock <= p.minimum_stock
    )
    .sort((a, b) => {
      // Out of stock first, then by how far below minimum
      const aGap = a.current_stock - a.minimum_stock;
      const bGap = b.current_stock - b.minimum_stock;
      return aGap - bGap;
    })
    .slice(0, 10)
    .map((p) => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      current_stock: p.current_stock,
      minimum_stock: p.minimum_stock,
    }));

  return {
    success: true,
    data: {
      kpis: {
        totalProducts,
        activeProducts,
        lowStockItems,
        outOfStockItems,
        inventoryValue,
        potentialRevenue,
      },
      lowStockProducts,
    },
  };
}


// ────────────────────────────────────────────────────────────
// CHART DATA — Sales + Purchases + Profit trends
// ────────────────────────────────────────────────────────────
export type ChartDataPoint = {
  date: string;       // YYYY-MM-DD
  label: string;      // "12 Oct"
  sales: number;
  purchases: number;
  profit: number;
};

export type DashboardChartData = {
  points: ChartDataPoint[];
  range: "today" | "7days" | "30days" | "month";
  fromDate: string;
  toDate: string;
  totals: {
    sales: number;
    purchases: number;
    profit: number;
  };
};

export async function getDashboardChartDataAction(
  range: "today" | "7days" | "30days" | "month" = "30days"
): Promise<ActionResult<DashboardChartData>> {
  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  // Compute date range
  const today = new Date();
  const toDate = new Date(today);
  let fromDate = new Date(today);

  switch (range) {
    case "today":
      fromDate = today;
      break;
    case "7days":
      fromDate.setDate(today.getDate() - 6);
      break;
    case "30days":
      fromDate.setDate(today.getDate() - 29);
      break;
    case "month":
      fromDate = new Date(today.getFullYear(), today.getMonth(), 1);
      break;
  }

  const fromISO = toISODate(fromDate);
  const toISO = toISODate(toDate);

  // Fetch sales in range
  const { data: salesData, error: salesErr } = await supabase
    .from("sales")
    .select("sale_date, grand_total")
    .eq("shop_id", shopId)
    .gte("sale_date", fromISO)
    .lte("sale_date", toISO);

  if (salesErr) {
    return { success: false, error: "Failed to load sales chart data" };
  }

  // Fetch purchases in range
  const { data: purchasesData, error: purchasesErr } = await supabase
    .from("purchases")
    .select("purchase_date, grand_total")
    .eq("shop_id", shopId)
    .gte("purchase_date", fromISO)
    .lte("purchase_date", toISO);

  if (purchasesErr) {
    return { success: false, error: "Failed to load purchases chart data" };
  }

  // Fetch sale_items for profit calculation (need COGS)
  const { data: saleItemsData, error: itemsErr } = await supabase
    .from("sale_items")
    .select(
      `
      quantity, purchase_price, line_subtotal, discount,
      sales:sale_id!inner (shop_id, sale_date)
    `
    )
    .eq("sales.shop_id", shopId)
    .gte("sales.sale_date", fromISO)
    .lte("sales.sale_date", toISO);

  if (itemsErr) {
    return { success: false, error: "Failed to load profit data" };
  }

  // Aggregate by date
  const dailyMap = new Map<
    string,
    { sales: number; purchases: number; revenue: number; cost: number }
  >();

  // Initialize all dates in range (so gaps show as 0)
  const current = new Date(fromDate);
  while (current <= toDate) {
    const key = toISODate(current);
    dailyMap.set(key, { sales: 0, purchases: 0, revenue: 0, cost: 0 });
    current.setDate(current.getDate() + 1);
  }

  for (const s of salesData ?? []) {
    const key = s.sale_date;
    const entry = dailyMap.get(key);
    if (entry) entry.sales += Number(s.grand_total) || 0;
  }

  for (const p of purchasesData ?? []) {
    const key = p.purchase_date;
    const entry = dailyMap.get(key);
    if (entry) entry.purchases += Number(p.grand_total) || 0;
  }

  for (const item of saleItemsData ?? []) {
    const key = (item.sales as any)?.sale_date;
    if (!key) continue;
    const entry = dailyMap.get(key);
    if (!entry) continue;

    const qty = Number(item.quantity) || 0;
    const purchasePrice = Number(item.purchase_price) || 0;
    const lineSubtotal = Number(item.line_subtotal) || 0;
    const discount = Number(item.discount) || 0;

    entry.revenue += lineSubtotal - discount;
    entry.cost += qty * purchasePrice;
  }

  // Build points array
  const points: ChartDataPoint[] = [];
  let totalSales = 0;
  let totalPurchases = 0;
  let totalProfit = 0;

  const sortedDates = Array.from(dailyMap.keys()).sort();
  for (const date of sortedDates) {
    const entry = dailyMap.get(date)!;
    const profit = entry.revenue - entry.cost;

    totalSales += entry.sales;
    totalPurchases += entry.purchases;
    totalProfit += profit;

    points.push({
      date,
      label: formatShortDate(date),
      sales: round2(entry.sales),
      purchases: round2(entry.purchases),
      profit: round2(profit),
    });
  }

  return {
    success: true,
    data: {
      points,
      range,
      fromDate: fromISO,
      toDate: toISO,
      totals: {
        sales: round2(totalSales),
        purchases: round2(totalPurchases),
        profit: round2(totalProfit),
      },
    },
  };
}

/**
 * Format date as YYYY-MM-DD in Indian Standard Time (IST).
 * Server is UTC — this ensures dates match what user sees in India.
 */
function toISODate(d: Date): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(d); // returns "YYYY-MM-DD"
}

function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  return `${parseInt(d, 10)} ${months[parseInt(m, 10) - 1]}`;
}