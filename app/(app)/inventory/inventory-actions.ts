"use server";

import { createClient } from "@/lib/supabase/server";

// ────────────────────────────────────────────────────────────
// TYPES
// ────────────────────────────────────────────────────────────
export type StockRow = {
  id: string;
  name: string;
  sku: string;
  brand: string | null;
  category_name: string | null;
  current_stock: number;
  minimum_stock: number;
  purchase_price: number;
  selling_price: number;
  stock_value: number;
  status: "in_stock" | "low_stock" | "out_of_stock";
  last_updated: string;
};

export type TransactionRow = {
  id: string;
  product_id: string;
  product_name: string;
  product_sku: string;
  type: "PURCHASE" | "SALE" | "RETURN" | "ADJUSTMENT" | "TRANSFER";
  quantity: number;
  stock_before: number;
  stock_after: number;
  reference_type: string | null;
  reference_id: string | null;
  reason: string | null;
  created_at: string;
  created_by_name: string | null;
};

export type StockFilter = {
  q?: string;
  status?: "all" | "in_stock" | "low_stock" | "out_of_stock";
};

export type TransactionFilter = {
  q?: string;
  type?: "all" | "PURCHASE" | "SALE" | "RETURN" | "ADJUSTMENT" | "TRANSFER";
  productId?: string;
  page?: number;
  pageSize?: number;
};

export type TransactionListResult = {
  rows: TransactionRow[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

// ────────────────────────────────────────────────────────────
// AUTH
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

  const { data: profile } = await supabase
    .from("profiles")
    .select("shop_id, is_active")
    .eq("id", user.id)
    .single();

  if (!profile) {
    return { error: "Profile not found" as const, supabase: null, shopId: null };
  }

  return { error: null, supabase, shopId: profile.shop_id };
}

// ────────────────────────────────────────────────────────────
// STOCK LEVELS
// ────────────────────────────────────────────────────────────
export async function getStockLevelsAction(
  filter: StockFilter = {}
): Promise<ActionResult<StockRow[]>> {
  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  let query = supabase
    .from("products")
    .select(
      `
      id, name, sku, brand, current_stock, minimum_stock,
      purchase_price, selling_price, updated_at,
      categories:category_id (name)
    `
    )
    .eq("shop_id", shopId)
    .eq("is_active", true);

  if (filter.q && filter.q.trim().length > 0) {
    const search = `%${filter.q.trim()}%`;
    query = query.or(`name.ilike.${search},sku.ilike.${search},brand.ilike.${search}`);
  }

  // Stock status filters use SQL where possible
  if (filter.status === "in_stock") {
    // current_stock > minimum_stock
    query = query.filter("current_stock", "gt", 0);
  } else if (filter.status === "out_of_stock") {
    query = query.eq("current_stock", 0);
  }

  const { data, error } = await query.order("current_stock", { ascending: true });

  if (error) {
    return { success: false, error: "Failed to load stock levels" };
  }

  const rows: StockRow[] = (data ?? []).map((p: any) => {
    const stock = Number(p.current_stock) || 0;
    const minStock = Number(p.minimum_stock) || 0;
    const cost = Number(p.purchase_price) || 0;

    let status: "in_stock" | "low_stock" | "out_of_stock";
    if (stock === 0) status = "out_of_stock";
    else if (stock <= minStock) status = "low_stock";
    else status = "in_stock";

    return {
      id: p.id,
      name: p.name,
      sku: p.sku,
      brand: p.brand,
      category_name: p.categories?.name ?? null,
      current_stock: stock,
      minimum_stock: minStock,
      purchase_price: cost,
      selling_price: Number(p.selling_price) || 0,
      stock_value: Math.round(stock * cost * 100) / 100,
      status,
      last_updated: p.updated_at,
    };
  });

  // Filter by status in JS (since in_stock is a derived state)
  let filtered = rows;
  if (filter.status === "in_stock") {
    filtered = rows.filter((r) => r.status === "in_stock");
  } else if (filter.status === "low_stock") {
    filtered = rows.filter((r) => r.status === "low_stock");
  } else if (filter.status === "out_of_stock") {
    filtered = rows.filter((r) => r.status === "out_of_stock");
  }

  return { success: true, data: filtered };
}

// ────────────────────────────────────────────────────────────
// TRANSACTION HISTORY
// ────────────────────────────────────────────────────────────
export async function getTransactionHistoryAction(
  filter: TransactionFilter = {}
): Promise<ActionResult<TransactionListResult>> {
  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  const page = filter.page ?? 1;
  const pageSize = filter.pageSize ?? 30;

  let query = supabase
    .from("inventory_transactions")
    .select(
      `
      id, product_id, type, quantity, stock_before, stock_after,
      reference_type, reference_id, reason, created_at, created_by,
      products:product_id (name, sku),
      profiles:created_by (full_name)
    `,
      { count: "exact" }
    )
    .eq("shop_id", shopId)
    .order("created_at", { ascending: false });

  if (filter.type && filter.type !== "all") {
    query = query.eq("type", filter.type);
  }

  if (filter.productId && filter.productId.length > 0) {
    query = query.eq("product_id", filter.productId);
  }

  if (filter.q && filter.q.trim().length > 0) {
    const search = `%${filter.q.trim()}%`;
    query = query.ilike("reason", search);
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);

  const { data, error, count } = await query;

  if (error) {
    return { success: false, error: "Failed to load transaction history" };
  }

  const rows: TransactionRow[] = (data ?? []).map((t: any) => ({
    id: t.id,
    product_id: t.product_id,
    product_name: t.products?.name ?? "Unknown",
    product_sku: t.products?.sku ?? "",
    type: t.type,
    quantity: t.quantity,
    stock_before: t.stock_before,
    stock_after: t.stock_after,
    reference_type: t.reference_type,
    reference_id: t.reference_id,
    reason: t.reason,
    created_at: t.created_at,
    created_by_name: t.profiles?.full_name ?? null,
  }));

  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return {
    success: true,
    data: { rows, totalCount, page, pageSize, totalPages },
  };
}