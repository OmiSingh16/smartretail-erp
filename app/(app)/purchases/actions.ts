"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import {
  purchaseSchema,
  purchaseFiltersSchema,
  calculatePurchaseTotals,
  type PurchaseInput,
  type PurchaseFilters,
} from "@/lib/validations/purchase";

// ────────────────────────────────────────────────────────────
// TYPES
// ────────────────────────────────────────────────────────────
export type PurchaseRow = {
  id: string;
  invoice_number: string;
  supplier_id: string;
  supplier_name: string | null;
  purchase_date: string;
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

export type PurchaseItemRow = {
  id: string;
  product_id: string;
  product_name: string;
  product_sku: string;
  quantity: number;
  unit_price: number;
  gst_percentage: number;
  discount: number;
  line_subtotal: number;
  line_gst: number;
  line_total: number;
};

export type PurchaseDetail = PurchaseRow & {
  items: PurchaseItemRow[];
};

export type PurchaseListResult = {
  rows: PurchaseRow[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type SupplierOption = {
  id: string;
  name: string;
  phone: string;
};

export type ProductOption = {
  id: string;
  name: string;
  sku: string;
  purchase_price: number;
  gst_percentage: number;
};

type ActionResult<T = void> =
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
// CREATE PURCHASE (atomic via Postgres function)
// ────────────────────────────────────────────────────────────
export async function createPurchaseAction(
  input: PurchaseInput
): Promise<ActionResult<{ id: string; invoiceNumber: string }>> {
  const parsed = purchaseSchema.safeParse(input);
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

  // Pre-calculate totals (server-side — never trust client)
  const totals = calculatePurchaseTotals(d.items);

  // Validate paid ≤ grandTotal
  if (d.paidAmount > totals.grandTotal) {
    return {
      success: false,
      error: `Paid amount (₹${d.paidAmount}) cannot exceed grand total (₹${totals.grandTotal})`,
    };
  }

  // Build payload for RPC
  const payload = {
    shop_id: shopId,
    supplier_id: d.supplierId,
    invoice_number: d.invoiceNumber,
    purchase_date: d.purchaseDate,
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

  const { data, error } = await supabase.rpc("create_purchase", {
    p_payload: payload,
  });

  if (error) {
    // 🔍 DEBUG: log the full error so we can see what Postgres says
    console.error("[createPurchaseAction] RPC error:", {
      message: error.message,
      code: (error as any).code,
      details: (error as any).details,
      hint: (error as any).hint,
      payload,
    });

    const msg = error.message || "";

    if (msg.includes("Quantity must be positive")) {
      return { success: false, error: "All items must have quantity > 0" };
    }
    if (msg.includes("Paid amount")) {
      return { success: false, error: msg };
    }
    if (msg.includes("Supplier not found")) {
      return { success: false, error: "Selected supplier is invalid" };
    }
    if (msg.includes("Product not found")) {
      return { success: false, error: "One of the products is invalid" };
    }
    if (msg.includes("duplicate key") || msg.includes("unique constraint")) {
      return {
        success: false,
        error: "A purchase with this invoice number already exists",
      };
    }
    if (msg.includes("at least one item")) {
      return { success: false, error: "Add at least one item" };
    }
    if (msg.includes("Supplier does not belong")) {
      return { success: false, error: "Supplier does not belong to your shop" };
    }
    if (msg.includes("Product does not belong")) {
      return { success: false, error: "Product does not belong to your shop" };
    }

    // Return the actual Postgres message instead of generic — helps debugging
    return { success: false, error: msg || "Failed to create purchase" };
  }

  revalidatePath("/purchases");
  revalidatePath("/products");
  revalidatePath("/dashboard");

  return {
    success: true,
    data: { id: data as string, invoiceNumber: d.invoiceNumber },
  };
}

// ────────────────────────────────────────────────────────────
// LIST PURCHASES
// ────────────────────────────────────────────────────────────
export async function listPurchasesAction(
  filters: Partial<PurchaseFilters> = {}
): Promise<ActionResult<PurchaseListResult>> {
  const parsed = purchaseFiltersSchema.safeParse(filters);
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

  const { q, supplierId, status, fromDate, toDate, page, pageSize } =
    parsed.data;

  let query = supabase
    .from("purchases")
    .select(
      `
      id, invoice_number, supplier_id, purchase_date,
      subtotal, discount, gst_amount, grand_total,
      paid_amount, due_amount, payment_status, payment_method,
      notes, created_at,
      suppliers:supplier_id (name),
      purchase_items:purchase_items (count)
    `,
      { count: "exact" }
    )
    .eq("shop_id", shopId);

  if (q && q.trim().length > 0) {
    const search = `%${q.trim()}%`;
    query = query.ilike("invoice_number", search);
  }

  if (supplierId && supplierId.length > 0) {
    query = query.eq("supplier_id", supplierId);
  }

  if (status === "paid") query = query.eq("payment_status", "PAID");
  if (status === "partial") query = query.eq("payment_status", "PARTIAL");
  if (status === "due") query = query.eq("payment_status", "DUE");

  if (fromDate && fromDate.length > 0) {
    query = query.gte("purchase_date", fromDate);
  }
  if (toDate && toDate.length > 0) {
    query = query.lte("purchase_date", toDate);
  }

  query = query.order("purchase_date", { ascending: false });
  query = query.order("created_at", { ascending: false });

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);

  const { data, error, count } = await query;

  if (error) {
    return { success: false, error: "Failed to load purchases" };
  }

  const rows: PurchaseRow[] = (data ?? []).map((row: any) => ({
    id: row.id,
    invoice_number: row.invoice_number,
    supplier_id: row.supplier_id,
    supplier_name: row.suppliers?.name ?? null,
    purchase_date: row.purchase_date,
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
    item_count: row.purchase_items?.[0]?.count ?? 0,
  }));

  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return {
    success: true,
    data: { rows, totalCount, page, pageSize, totalPages },
  };
}

// ────────────────────────────────────────────────────────────
// GET ONE (with items)
// ────────────────────────────────────────────────────────────
export async function getPurchaseByIdAction(
  id: string
): Promise<ActionResult<PurchaseDetail>> {
  if (!id) return { success: false, error: "Missing purchase ID" };

  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  const { data: purchase, error: pErr } = await supabase
    .from("purchases")
    .select(
      `
      id, invoice_number, supplier_id, purchase_date,
      subtotal, discount, gst_amount, grand_total,
      paid_amount, due_amount, payment_status, payment_method,
      notes, created_at,
      suppliers:supplier_id (name)
    `
    )
    .eq("id", id)
    .eq("shop_id", shopId)
    .single();

  if (pErr || !purchase) {
    return { success: false, error: "Purchase not found" };
  }

  const { data: items, error: iErr } = await supabase
    .from("purchase_items")
    .select(
      "id, product_id, product_name, product_sku, quantity, unit_price, gst_percentage, discount, line_subtotal, line_gst, line_total"
    )
    .eq("purchase_id", id)
    .order("created_at", { ascending: true });

  if (iErr) {
    return { success: false, error: "Failed to load purchase items" };
  }

  const row: PurchaseDetail = {
    id: purchase.id,
    invoice_number: purchase.invoice_number,
    supplier_id: purchase.supplier_id,
    supplier_name: (purchase.suppliers as any)?.name ?? null,
    purchase_date: purchase.purchase_date,
    subtotal: Number(purchase.subtotal),
    discount: Number(purchase.discount),
    gst_amount: Number(purchase.gst_amount),
    grand_total: Number(purchase.grand_total),
    paid_amount: Number(purchase.paid_amount),
    due_amount: Number(purchase.due_amount),
    payment_status: purchase.payment_status,
    payment_method: purchase.payment_method,
    notes: purchase.notes,
    created_at: purchase.created_at,
    items: (items ?? []).map((it) => ({
      id: it.id,
      product_id: it.product_id,
      product_name: it.product_name,
      product_sku: it.product_sku,
      quantity: it.quantity,
      unit_price: Number(it.unit_price),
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
// OPTIONS for dropdowns
// ────────────────────────────────────────────────────────────
export async function listSupplierOptionsAction(): Promise<
  ActionResult<SupplierOption[]>
> {
  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  const { data, error } = await supabase
    .from("suppliers")
    .select("id, name, phone")
    .eq("shop_id", shopId)
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) {
    return { success: false, error: "Failed to load suppliers" };
  }

  return { success: true, data: data ?? [] };
}

export async function listProductOptionsAction(): Promise<
  ActionResult<ProductOption[]>
> {
  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  const { data, error } = await supabase
    .from("products")
    .select("id, name, sku, purchase_price, gst_percentage")
    .eq("shop_id", shopId)
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) {
    return { success: false, error: "Failed to load products" };
  }

  return {
    success: true,
    data: (data ?? []).map((p) => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      purchase_price: Number(p.purchase_price),
      gst_percentage: Number(p.gst_percentage),
    })),
  };
}