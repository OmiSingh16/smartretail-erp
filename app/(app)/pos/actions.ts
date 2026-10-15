"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import {
  saleSchema,
  saleFiltersSchema,
  calculateSaleTotals,
  type SaleInput,
  type SaleFilters,
} from "@/lib/validations/sale";

// ────────────────────────────────────────────────────────────
// TYPES
// ────────────────────────────────────────────────────────────
export type SaleRow = {
  id: string;
  invoice_number: string;
  customer_id: string | null;
  customer_name: string | null;
  sale_date: string;
  subtotal: number;
  discount: number;
  gst_amount: number;
  grand_total: number;
  paid_amount: number;
  due_amount: number;
  payment_status: "PAID" | "PARTIAL" | "DUE";
  payment_method: string | null;
  notes: string | null;
  created_at: string;
  item_count?: number;
};

export type SaleItemRow = {
  id: string;
  product_id: string;
  product_name: string;
  product_sku: string;
  quantity: number;
  unit_price: number;
  purchase_price: number;
  gst_percentage: number;
  discount: number;
  line_subtotal: number;
  line_gst: number;
  line_total: number;
};

export type SaleDetail = SaleRow & {
  items: SaleItemRow[];
};

export type SaleListResult = {
  rows: SaleRow[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type CustomerOption = {
  id: string;
  name: string;
  phone: string;
};

export type ProductForPOS = {
  id: string;
  name: string;
  sku: string;
  barcode: string | null;
  brand: string | null;
  category_id: string | null;
  category_name: string | null;
  selling_price: number;
  gst_percentage: number;
  current_stock: number;
  minimum_stock: number;
};

export type CategoryFilter = {
  id: string;
  name: string;
};

type ActionResult<T = void> =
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

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("shop_id, is_active")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return {
      error: "Profile not found" as const,
      supabase: null,
      shopId: null,
    };
  }

  if (!profile.is_active) {
    return {
      error: "Account is inactive" as const,
      supabase: null,
      shopId: null,
    };
  }

  return { error: null, supabase, shopId: profile.shop_id };
}

// ────────────────────────────────────────────────────────────
// CREATE SALE (atomic via Postgres RPC)
// ────────────────────────────────────────────────────────────
export async function createSaleAction(
  input: SaleInput
): Promise<
  ActionResult<{
    id: string;
    invoiceNumber: string;
    grandTotal: number;
    dueAmount: number;
  }>
> {
  const parsed = saleSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  const d = parsed.data;

  // Server-side totals check
  const totals = calculateSaleTotals(d.items);

  if (d.paidAmount > totals.grandTotal) {
    return {
      success: false,
      error: `Paid amount (₹${d.paidAmount}) cannot exceed grand total (₹${totals.grandTotal})`,
    };
  }

  // Credit sale requires customer
  if (!d.customerId && d.paidAmount < totals.grandTotal) {
    return {
      success: false,
      error: "Credit sales require a registered customer",
    };
  }

  const payload = {
    shop_id: shopId,
    customer_id: d.customerId && d.customerId.length > 0 ? d.customerId : null,
    sale_date: d.saleDate,
    paid_amount: d.paidAmount,
    payment_method: d.paymentMethod ?? null,
    notes: d.notes && d.notes.length > 0 ? d.notes : null,
    items: d.items.map((item) => ({
      product_id: item.productId,
      quantity: item.quantity,
      unit_price: item.unitPrice,
      gst_percentage: item.gstPercentage,
      discount: item.discount,
    })),
  };

  const { data, error } = await supabase.rpc("create_sale", {
    p_payload: payload,
  });

  if (error) {
    console.error("[createSaleAction] RPC error:", {
      message: error.message,
      code: (error as any).code,
      details: (error as any).details,
      payload,
    });

    const msg = error.message || "";

    if (msg.includes("Insufficient stock")) {
      return { success: false, error: msg };
    }
    if (msg.includes("Paid amount")) {
      return { success: false, error: msg };
    }
    if (msg.includes("Customer not found")) {
      return { success: false, error: "Selected customer is invalid" };
    }
    if (msg.includes("Product not found")) {
      return { success: false, error: "One of the products is invalid" };
    }
    if (msg.includes("at least one item")) {
      return { success: false, error: "Add at least one item" };
    }
    if (msg.includes("Credit sale requires")) {
      return { success: false, error: msg };
    }
    if (msg.includes("Quantity must be positive")) {
      return { success: false, error: "All quantities must be positive" };
    }
    if (msg.includes("duplicate key") || msg.includes("unique constraint")) {
      return {
        success: false,
        error: "Invoice number collision. Please try again.",
      };
    }

    return { success: false, error: msg || "Failed to create sale" };
  }

  const result = data as {
    id: string;
    invoice_number: string;
    grand_total: number;
    paid_amount: number;
    due_amount: number;
    payment_status: string;
  };

  revalidatePath("/pos");
  revalidatePath("/sales");
  revalidatePath("/products");
  revalidatePath("/dashboard");

  return {
    success: true,
    data: {
      id: result.id,
      invoiceNumber: result.invoice_number,
      grandTotal: Number(result.grand_total),
      dueAmount: Number(result.due_amount),
    },
  };
}

// ────────────────────────────────────────────────────────────
// LIST SALES
// ────────────────────────────────────────────────────────────
export async function listSalesAction(
  filters: Partial<SaleFilters> = {}
): Promise<ActionResult<SaleListResult>> {
  const parsed = saleFiltersSchema.safeParse(filters);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid filters",
    };
  }

  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  const { q, customerId, status, fromDate, toDate, page, pageSize } =
    parsed.data;

  let query = supabase
    .from("sales")
    .select(
      `
      id, invoice_number, customer_id, sale_date,
      subtotal, discount, gst_amount, grand_total,
      paid_amount, due_amount, payment_status, payment_method,
      notes, created_at,
      customers:customer_id (name),
      sale_items:sale_items (count)
    `,
      { count: "exact" }
    )
    .eq("shop_id", shopId);

  if (q && q.trim().length > 0) {
    const search = `%${q.trim()}%`;
    query = query.ilike("invoice_number", search);
  }

  if (customerId && customerId.length > 0) {
    query = query.eq("customer_id", customerId);
  }

  if (status === "paid") query = query.eq("payment_status", "PAID");
  if (status === "partial") query = query.eq("payment_status", "PARTIAL");
  if (status === "due") query = query.eq("payment_status", "DUE");

  if (fromDate && fromDate.length > 0) {
    query = query.gte("sale_date", fromDate);
  }
  if (toDate && toDate.length > 0) {
    query = query.lte("sale_date", toDate);
  }

  query = query.order("sale_date", { ascending: false });
  query = query.order("created_at", { ascending: false });

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);

  const { data, error, count } = await query;

  if (error) {
    return { success: false, error: "Failed to load sales" };
  }

  const rows: SaleRow[] = (data ?? []).map((row: any) => ({
    id: row.id,
    invoice_number: row.invoice_number,
    customer_id: row.customer_id,
    customer_name: row.customers?.name ?? "Walk-in",
    sale_date: row.sale_date,
    subtotal: Number(row.subtotal),
    discount: Number(row.discount),
    gst_amount: Number(row.gst_amount),
    grand_total: Number(row.grand_total),
    paid_amount: Number(row.paid_amount),
    due_amount: Number(row.due_amount),
    payment_status: row.payment_status,
    payment_method: row.payment_method,
    notes: row.notes,
    created_at: row.created_at,
    item_count: row.sale_items?.[0]?.count ?? 0,
  }));

  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return {
    success: true,
    data: { rows, totalCount, page, pageSize, totalPages },
  };
}

// ────────────────────────────────────────────────────────────
// GET ONE
// ────────────────────────────────────────────────────────────
export async function getSaleByIdAction(
  id: string
): Promise<ActionResult<SaleDetail>> {
  if (!id) return { success: false, error: "Missing sale ID" };

  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  const { data: sale, error: sErr } = await supabase
    .from("sales")
    .select(
      `
      id, invoice_number, customer_id, sale_date,
      subtotal, discount, gst_amount, grand_total,
      paid_amount, due_amount, payment_status, payment_method,
      notes, created_at,
      customers:customer_id (name)
    `
    )
    .eq("id", id)
    .eq("shop_id", shopId)
    .single();

  if (sErr || !sale) {
    return { success: false, error: "Sale not found" };
  }

  const { data: items, error: iErr } = await supabase
    .from("sale_items")
    .select(
      "id, product_id, product_name, product_sku, quantity, unit_price, purchase_price, gst_percentage, discount, line_subtotal, line_gst, line_total"
    )
    .eq("sale_id", id)
    .order("created_at", { ascending: true });

  if (iErr) {
    return { success: false, error: "Failed to load sale items" };
  }

  const row: SaleDetail = {
    id: sale.id,
    invoice_number: sale.invoice_number,
    customer_id: sale.customer_id,
    customer_name: (sale.customers as any)?.name ?? "Walk-in",
    sale_date: sale.sale_date,
    subtotal: Number(sale.subtotal),
    discount: Number(sale.discount),
    gst_amount: Number(sale.gst_amount),
    grand_total: Number(sale.grand_total),
    paid_amount: Number(sale.paid_amount),
    due_amount: Number(sale.due_amount),
    payment_status: sale.payment_status,
    payment_method: sale.payment_method,
    notes: sale.notes,
    created_at: sale.created_at,
    items: (items ?? []).map((it) => ({
      id: it.id,
      product_id: it.product_id,
      product_name: it.product_name,
      product_sku: it.product_sku,
      quantity: it.quantity,
      unit_price: Number(it.unit_price),
      purchase_price: Number(it.purchase_price),
      gst_percentage: Number(it.gst_percentage),
      discount: Number(it.discount),
      line_subtotal: Number(it.line_subtotal),
      line_gst: Number(it.line_gst),
      line_total: Number(it.line_total),
    })),
  };

  return { success: true, data: row };
}

// ────────────────────────────────────────────────────────────
// OPTIONS for POS UI
// ────────────────────────────────────────────────────────────
export async function listCustomerOptionsAction(): Promise<
  ActionResult<CustomerOption[]>
> {
  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  const { data, error } = await supabase
    .from("customers")
    .select("id, name, phone")
    .eq("shop_id", shopId)
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) {
    return { success: false, error: "Failed to load customers" };
  }

  return { success: true, data: data ?? [] };
}

export async function listProductsForPOSAction(): Promise<
  ActionResult<ProductForPOS[]>
> {
  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  const { data, error } = await supabase
    .from("products")
    .select(
      `
      id, name, sku, barcode, brand, category_id,
      selling_price, gst_percentage,
      current_stock, minimum_stock,
      categories:category_id (name)
    `
    )
    .eq("shop_id", shopId)
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) {
    return { success: false, error: "Failed to load products" };
  }

  return {
    success: true,
    data: (data ?? []).map((p: any) => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      barcode: p.barcode,
      brand: p.brand,
      category_id: p.category_id,
      category_name: p.categories?.name ?? null,
      selling_price: Number(p.selling_price),
      gst_percentage: Number(p.gst_percentage),
      current_stock: p.current_stock,
      minimum_stock: p.minimum_stock,
    })),
  };
}

export async function listCategoryFiltersAction(): Promise<
  ActionResult<CategoryFilter[]>
> {
  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  const { data, error } = await supabase
    .from("categories")
    .select("id, name")
    .eq("shop_id", shopId)
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) {
    return { success: false, error: "Failed to load categories" };
  }

  return { success: true, data: data ?? [] };
}


// ────────────────────────────────────────────────────────────
// SHOP DETAILS (for invoice header)
// ────────────────────────────────────────────────────────────
export type ShopDetails = {
  name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  gstin: string | null;
};

export async function getShopDetailsAction(): Promise<
  ActionResult<ShopDetails>
> {
  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  const { data, error } = await supabase
    .from("shops")
    .select("name, address, phone, email, gstin")
    .eq("id", shopId)
    .single();

  if (error || !data) {
    return { success: false, error: "Failed to load shop details" };
  }

  return { success: true, data };
}
