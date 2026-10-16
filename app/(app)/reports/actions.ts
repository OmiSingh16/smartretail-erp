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
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(d);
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


// ════════════════════════════════════════════════════════════
// CUSTOMER REPORT
// ════════════════════════════════════════════════════════════
export type CustomerReportSummary = {
  totalCustomers: number;
  activeCustomers: number;
  totalRevenue: number;
  totalOutstanding: number;
  totalInvoices: number;
};

export type CustomerReportRow = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  gstin: string | null;
  invoice_count: number;
  total_purchases: number;
  total_paid: number;
  outstanding: number;
  last_purchase_date: string | null;
  is_active: boolean;
};

export type CustomerReportData = {
  summary: CustomerReportSummary;
  rows: CustomerReportRow[];
  fromDate: string;
  toDate: string;
};

export async function getCustomerReportAction(
  fromDate: string,
  toDate: string
): Promise<ActionResult<CustomerReportData>> {
  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  const defaults = getDefaultDates();
  const from = fromDate || defaults.fromDate;
  const to = toDate || defaults.toDate;

  const { data: customers, error: custErr } = await supabase
    .from("customers")
    .select("id, name, phone, email, gstin, is_active")
    .eq("shop_id", shopId)
    .order("name", { ascending: true });

  if (custErr) {
    return { success: false, error: "Failed to load customers" };
  }

  const { data: sales, error: salesErr } = await supabase
    .from("sales")
    .select("id, customer_id, sale_date, grand_total, paid_amount, due_amount")
    .eq("shop_id", shopId)
    .not("customer_id", "is", null)
    .gte("sale_date", from)
    .lte("sale_date", to);

  if (salesErr) {
    return { success: false, error: "Failed to load sales for report" };
  }

  const map = new Map<
    string,
    {
      invoice_count: number;
      total_purchases: number;
      total_paid: number;
      outstanding: number;
      last_purchase_date: string | null;
    }
  >();

  for (const s of sales ?? []) {
    const cid = s.customer_id;
    if (!cid) continue;

    if (!map.has(cid)) {
      map.set(cid, {
        invoice_count: 0,
        total_purchases: 0,
        total_paid: 0,
        outstanding: 0,
        last_purchase_date: null,
      });
    }

    const agg = map.get(cid)!;
    agg.invoice_count += 1;
    agg.total_purchases += Number(s.grand_total) || 0;
    agg.total_paid += Number(s.paid_amount) || 0;
    agg.outstanding += Number(s.due_amount) || 0;

    if (!agg.last_purchase_date || s.sale_date > agg.last_purchase_date) {
      agg.last_purchase_date = s.sale_date;
    }
  }

  const summary: CustomerReportSummary = {
    totalCustomers: customers?.length ?? 0,
    activeCustomers: (customers ?? []).filter((c) => c.is_active).length,
    totalRevenue: 0,
    totalOutstanding: 0,
    totalInvoices: 0,
  };

  const rows: CustomerReportRow[] = (customers ?? []).map((c) => {
    const agg = map.get(c.id) ?? {
      invoice_count: 0,
      total_purchases: 0,
      total_paid: 0,
      outstanding: 0,
      last_purchase_date: null,
    };

    summary.totalRevenue += agg.total_purchases;
    summary.totalOutstanding += agg.outstanding;
    summary.totalInvoices += agg.invoice_count;

    return {
      id: c.id,
      name: c.name,
      phone: c.phone,
      email: c.email,
      gstin: c.gstin,
      invoice_count: agg.invoice_count,
      total_purchases: round2(agg.total_purchases),
      total_paid: round2(agg.total_paid),
      outstanding: round2(agg.outstanding),
      last_purchase_date: agg.last_purchase_date,
      is_active: c.is_active,
    };
  });

  rows.sort((a, b) => b.total_purchases - a.total_purchases);

  summary.totalRevenue = round2(summary.totalRevenue);
  summary.totalOutstanding = round2(summary.totalOutstanding);

  return {
    success: true,
    data: { summary, rows, fromDate: from, toDate: to },
  };
}


// ════════════════════════════════════════════════════════════
// SUPPLIER REPORT
// ════════════════════════════════════════════════════════════
export type SupplierReportSummary = {
  totalSuppliers: number;
  activeSuppliers: number;
  totalPurchases: number;
  totalPayable: number;
  totalInvoices: number;
};

export type SupplierReportRow = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  gstin: string | null;
  invoice_count: number;
  total_purchases: number;
  total_paid: number;
  payable: number;
  last_purchase_date: string | null;
  is_active: boolean;
};

export type SupplierReportData = {
  summary: SupplierReportSummary;
  rows: SupplierReportRow[];
  fromDate: string;
  toDate: string;
};

export async function getSupplierReportAction(
  fromDate: string,
  toDate: string
): Promise<ActionResult<SupplierReportData>> {
  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  const defaults = getDefaultDates();
  const from = fromDate || defaults.fromDate;
  const to = toDate || defaults.toDate;

  const { data: suppliers, error: suppErr } = await supabase
    .from("suppliers")
    .select("id, name, phone, email, gstin, is_active")
    .eq("shop_id", shopId)
    .order("name", { ascending: true });

  if (suppErr) {
    return { success: false, error: "Failed to load suppliers" };
  }

  const { data: purchases, error: purchErr } = await supabase
    .from("purchases")
    .select("id, supplier_id, purchase_date, grand_total, paid_amount, due_amount")
    .eq("shop_id", shopId)
    .gte("purchase_date", from)
    .lte("purchase_date", to);

  if (purchErr) {
    return { success: false, error: "Failed to load purchases for report" };
  }

  const map = new Map<
    string,
    {
      invoice_count: number;
      total_purchases: number;
      total_paid: number;
      payable: number;
      last_purchase_date: string | null;
    }
  >();

  for (const p of purchases ?? []) {
    const sid = p.supplier_id;
    if (!sid) continue;

    if (!map.has(sid)) {
      map.set(sid, {
        invoice_count: 0,
        total_purchases: 0,
        total_paid: 0,
        payable: 0,
        last_purchase_date: null,
      });
    }

    const agg = map.get(sid)!;
    agg.invoice_count += 1;
    agg.total_purchases += Number(p.grand_total) || 0;
    agg.total_paid += Number(p.paid_amount) || 0;
    agg.payable += Number(p.due_amount) || 0;

    if (
      !agg.last_purchase_date ||
      p.purchase_date > agg.last_purchase_date
    ) {
      agg.last_purchase_date = p.purchase_date;
    }
  }

  const summary: SupplierReportSummary = {
    totalSuppliers: suppliers?.length ?? 0,
    activeSuppliers: (suppliers ?? []).filter((s) => s.is_active).length,
    totalPurchases: 0,
    totalPayable: 0,
    totalInvoices: 0,
  };

  const rows: SupplierReportRow[] = (suppliers ?? []).map((s) => {
    const agg = map.get(s.id) ?? {
      invoice_count: 0,
      total_purchases: 0,
      total_paid: 0,
      payable: 0,
      last_purchase_date: null,
    };

    summary.totalPurchases += agg.total_purchases;
    summary.totalPayable += agg.payable;
    summary.totalInvoices += agg.invoice_count;

    return {
      id: s.id,
      name: s.name,
      phone: s.phone,
      email: s.email,
      gstin: s.gstin,
      invoice_count: agg.invoice_count,
      total_purchases: round2(agg.total_purchases),
      total_paid: round2(agg.total_paid),
      payable: round2(agg.payable),
      last_purchase_date: agg.last_purchase_date,
      is_active: s.is_active,
    };
  });

  rows.sort((a, b) => b.total_purchases - a.total_purchases);

  summary.totalPurchases = round2(summary.totalPurchases);
  summary.totalPayable = round2(summary.totalPayable);

  return {
    success: true,
    data: { summary, rows, fromDate: from, toDate: to },
  };
}