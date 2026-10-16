"use server";

import { createClient } from "@/lib/supabase/server";

// ────────────────────────────────────────────────────────────
// TYPES
// ────────────────────────────────────────────────────────────
export type SalesReportSummary = {
  totalSales: number;
  invoiceCount: number;
  totalPaid: number;
  totalDue: number;
  totalGst: number;
  totalDiscount: number;
};

export type SalesReportRow = {
  id: string;
  invoice_number: string;
  sale_date: string;
  customer_name: string | null;
  grand_total: number;
  paid_amount: number;
  due_amount: number;
  payment_status: string;
  item_count: number;
};

export type SalesReportData = {
  summary: SalesReportSummary;
  rows: SalesReportRow[];
  fromDate: string;
  toDate: string;
};

export type PurchaseReportSummary = {
  totalPurchases: number;
  purchaseCount: number;
  totalPaid: number;
  totalDue: number;
  totalGst: number;
  totalDiscount: number;
};

export type PurchaseReportRow = {
  id: string;
  invoice_number: string;
  purchase_date: string;
  supplier_name: string | null;
  grand_total: number;
  paid_amount: number;
  due_amount: number;
  payment_status: string;
  item_count: number;
};

export type PurchaseReportData = {
  summary: PurchaseReportSummary;
  rows: PurchaseReportRow[];
  fromDate: string;
  toDate: string;
};

export type ProfitReportSummary = {
  totalRevenue: number;
  totalCost: number;
  grossProfit: number;
  marginPercent: number;
  unitsSold: number;
};

export type ProfitReportRow = {
  product_id: string;
  product_name: string;
  product_sku: string;
  units_sold: number;
  revenue: number;
  cost: number;
  profit: number;
  margin_percent: number;
};

export type ProfitReportData = {
  summary: ProfitReportSummary;
  rows: ProfitReportRow[];
  fromDate: string;
  toDate: string;
};

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

// ────────────────────────────────────────────────────────────
// AUTH HELPER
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
// DEFAULT DATE RANGE — last 30 days
// ────────────────────────────────────────────────────────────
function getDefaultDates() {
  const today = new Date();
  const from = new Date(today);
  from.setDate(from.getDate() - 29);

  return {
    fromDate: toISODate(from),
    toDate: toISODate(today),
  };
}

function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// ════════════════════════════════════════════════════════════
// SALES REPORT
// ════════════════════════════════════════════════════════════
export async function getSalesReportAction(
  fromDate: string,
  toDate: string
): Promise<ActionResult<SalesReportData>> {
  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  const defaults = getDefaultDates();
  const from = fromDate || defaults.fromDate;
  const to = toDate || defaults.toDate;

  const { data, error } = await supabase
    .from("sales")
    .select(
      `
      id, invoice_number, sale_date, grand_total, paid_amount, due_amount,
      payment_status, gst_amount, discount,
      customers:customer_id (name),
      sale_items:sale_items (count)
    `
    )
    .eq("shop_id", shopId)
    .gte("sale_date", from)
    .lte("sale_date", to)
    .order("sale_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    return { success: false, error: "Failed to load sales report" };
  }

  const raw = data ?? [];

  const summary: SalesReportSummary = {
    totalSales: 0,
    invoiceCount: raw.length,
    totalPaid: 0,
    totalDue: 0,
    totalGst: 0,
    totalDiscount: 0,
  };

  const rows: SalesReportRow[] = raw.map((row: any) => {
    summary.totalSales += Number(row.grand_total) || 0;
    summary.totalPaid += Number(row.paid_amount) || 0;
    summary.totalDue += Number(row.due_amount) || 0;
    summary.totalGst += Number(row.gst_amount) || 0;
    summary.totalDiscount += Number(row.discount) || 0;

    return {
      id: row.id,
      invoice_number: row.invoice_number,
      sale_date: row.sale_date,
      customer_name: row.customers?.name ?? null,
      grand_total: Number(row.grand_total),
      paid_amount: Number(row.paid_amount),
      due_amount: Number(row.due_amount),
      payment_status: row.payment_status,
      item_count: row.sale_items?.[0]?.count ?? 0,
    };
  });

  // Round to 2 decimals
  summary.totalSales = round2(summary.totalSales);
  summary.totalPaid = round2(summary.totalPaid);
  summary.totalDue = round2(summary.totalDue);
  summary.totalGst = round2(summary.totalGst);
  summary.totalDiscount = round2(summary.totalDiscount);

  return {
    success: true,
    data: { summary, rows, fromDate: from, toDate: to },
  };
}

// ════════════════════════════════════════════════════════════
// PURCHASE REPORT
// ════════════════════════════════════════════════════════════
export async function getPurchaseReportAction(
  fromDate: string,
  toDate: string
): Promise<ActionResult<PurchaseReportData>> {
  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  const defaults = getDefaultDates();
  const from = fromDate || defaults.fromDate;
  const to = toDate || defaults.toDate;

  const { data, error } = await supabase
    .from("purchases")
    .select(
      `
      id, invoice_number, purchase_date, grand_total, paid_amount, due_amount,
      payment_status, gst_amount, discount,
      suppliers:supplier_id (name),
      purchase_items:purchase_items (count)
    `
    )
    .eq("shop_id", shopId)
    .gte("purchase_date", from)
    .lte("purchase_date", to)
    .order("purchase_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    return { success: false, error: "Failed to load purchase report" };
  }

  const raw = data ?? [];

  const summary: PurchaseReportSummary = {
    totalPurchases: 0,
    purchaseCount: raw.length,
    totalPaid: 0,
    totalDue: 0,
    totalGst: 0,
    totalDiscount: 0,
  };

  const rows: PurchaseReportRow[] = raw.map((row: any) => {
    summary.totalPurchases += Number(row.grand_total) || 0;
    summary.totalPaid += Number(row.paid_amount) || 0;
    summary.totalDue += Number(row.due_amount) || 0;
    summary.totalGst += Number(row.gst_amount) || 0;
    summary.totalDiscount += Number(row.discount) || 0;

    return {
      id: row.id,
      invoice_number: row.invoice_number,
      purchase_date: row.purchase_date,
      supplier_name: row.suppliers?.name ?? null,
      grand_total: Number(row.grand_total),
      paid_amount: Number(row.paid_amount),
      due_amount: Number(row.due_amount),
      payment_status: row.payment_status,
      item_count: row.purchase_items?.[0]?.count ?? 0,
    };
  });

  summary.totalPurchases = round2(summary.totalPurchases);
  summary.totalPaid = round2(summary.totalPaid);
  summary.totalDue = round2(summary.totalDue);
  summary.totalGst = round2(summary.totalGst);
  summary.totalDiscount = round2(summary.totalDiscount);

  return {
    success: true,
    data: { summary, rows, fromDate: from, toDate: to },
  };
}

// ════════════════════════════════════════════════════════════
// PROFIT REPORT
// ════════════════════════════════════════════════════════════
export async function getProfitReportAction(
  fromDate: string,
  toDate: string
): Promise<ActionResult<ProfitReportData>> {
  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  const defaults = getDefaultDates();
  const from = fromDate || defaults.fromDate;
  const to = toDate || defaults.toDate;

  // Fetch sale_items joined with sales for date range
  const { data, error } = await supabase
    .from("sale_items")
    .select(
      `
      id, product_id, product_name, product_sku,
      quantity, unit_price, purchase_price, discount, line_subtotal, line_total,
      sales:sale_id!inner (shop_id, sale_date)
    `
    )
    .eq("sales.shop_id", shopId)
    .gte("sales.sale_date", from)
    .lte("sales.sale_date", to);

  if (error) {
    return { success: false, error: "Failed to load profit report" };
  }

  const raw = (data ?? []) as any[];

  // Aggregate per product
  const map = new Map<
    string,
    {
      product_id: string;
      product_name: string;
      product_sku: string;
      units_sold: number;
      revenue: number;
      cost: number;
    }
  >();

  for (const item of raw) {
    const key = item.product_id;
    const qty = Number(item.quantity) || 0;
    const revenue = Number(item.line_subtotal) - Number(item.discount || 0); // pre-GST
    const cost = qty * (Number(item.purchase_price) || 0);

    if (!map.has(key)) {
      map.set(key, {
        product_id: key,
        product_name: item.product_name,
        product_sku: item.product_sku,
        units_sold: 0,
        revenue: 0,
        cost: 0,
      });
    }

    const agg = map.get(key)!;
    agg.units_sold += qty;
    agg.revenue += revenue;
    agg.cost += cost;
  }

  const rows: ProfitReportRow[] = Array.from(map.values())
    .map((r) => {
      const profit = r.revenue - r.cost;
      const margin = r.revenue > 0 ? (profit / r.revenue) * 100 : 0;
      return {
        product_id: r.product_id,
        product_name: r.product_name,
        product_sku: r.product_sku,
        units_sold: r.units_sold,
        revenue: round2(r.revenue),
        cost: round2(r.cost),
        profit: round2(profit),
        margin_percent: round2(margin),
      };
    })
    .sort((a, b) => b.profit - a.profit);

  const summary: ProfitReportSummary = {
    totalRevenue: round2(rows.reduce((s, r) => s + r.revenue, 0)),
    totalCost: round2(rows.reduce((s, r) => s + r.cost, 0)),
    grossProfit: 0,
    marginPercent: 0,
    unitsSold: rows.reduce((s, r) => s + r.units_sold, 0),
  };

  summary.grossProfit = round2(summary.totalRevenue - summary.totalCost);
  summary.marginPercent =
    summary.totalRevenue > 0
      ? round2((summary.grossProfit / summary.totalRevenue) * 100)
      : 0;

  return {
    success: true,
    data: { summary, rows, fromDate: from, toDate: to },
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}


// ════════════════════════════════════════════════════════════
// INVENTORY REPORT
// ════════════════════════════════════════════════════════════
export type InventoryReportSummary = {
  totalProducts: number;
  activeProducts: number;
  totalUnits: number;
  inventoryValueAtCost: number;
  inventoryValueAtSelling: number;
  potentialProfit: number;
  lowStockCount: number;
  outOfStockCount: number;
};

export type InventoryReportRow = {
  id: string;
  name: string;
  sku: string;
  category_name: string | null;
  brand: string | null;
  current_stock: number;
  minimum_stock: number;
  purchase_price: number;
  selling_price: number;
  stock_value_at_cost: number;
  stock_value_at_selling: number;
  status: "in_stock" | "low_stock" | "out_of_stock";
  is_active: boolean;
};

export type InventoryReportData = {
  summary: InventoryReportSummary;
  rows: InventoryReportRow[];
};

export async function getInventoryReportAction(): Promise<
  ActionResult<InventoryReportData>
> {
  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  const { data, error } = await supabase
    .from("products")
    .select(
      `
      id, name, sku, brand, current_stock, minimum_stock,
      purchase_price, selling_price, is_active,
      categories:category_id (name)
    `
    )
    .eq("shop_id", shopId)
    .order("current_stock", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    return { success: false, error: "Failed to load inventory report" };
  }

  const raw = (data ?? []) as any[];

  const summary: InventoryReportSummary = {
    totalProducts: raw.length,
    activeProducts: 0,
    totalUnits: 0,
    inventoryValueAtCost: 0,
    inventoryValueAtSelling: 0,
    potentialProfit: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
  };

  const rows: InventoryReportRow[] = raw.map((p) => {
    const stock = Number(p.current_stock) || 0;
    const cost = Number(p.purchase_price) || 0;
    const sell = Number(p.selling_price) || 0;
    const minStock = Number(p.minimum_stock) || 0;

    const costValue = stock * cost;
    const sellValue = stock * sell;

    let status: "in_stock" | "low_stock" | "out_of_stock";
    if (stock === 0) status = "out_of_stock";
    else if (stock <= minStock) status = "low_stock";
    else status = "in_stock";

    if (p.is_active) summary.activeProducts += 1;
    summary.totalUnits += stock;
    summary.inventoryValueAtCost += costValue;
    summary.inventoryValueAtSelling += sellValue;
    if (status === "low_stock") summary.lowStockCount += 1;
    if (status === "out_of_stock") summary.outOfStockCount += 1;

    return {
      id: p.id,
      name: p.name,
      sku: p.sku,
      category_name: p.categories?.name ?? null,
      brand: p.brand,
      current_stock: stock,
      minimum_stock: minStock,
      purchase_price: cost,
      selling_price: sell,
      stock_value_at_cost: round2(costValue),
      stock_value_at_selling: round2(sellValue),
      status,
      is_active: p.is_active,
    };
  });

  summary.inventoryValueAtCost = round2(summary.inventoryValueAtCost);
  summary.inventoryValueAtSelling = round2(summary.inventoryValueAtSelling);
  summary.potentialProfit = round2(
    summary.inventoryValueAtSelling - summary.inventoryValueAtCost
  );

  return { success: true, data: { summary, rows } };
}