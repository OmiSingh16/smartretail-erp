"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import {
  productSchema,
  productUpdateSchema,
  productToggleSchema,
  productFiltersSchema,
  type ProductInput,
  type ProductUpdateInput,
  type ProductToggleInput,
  type ProductFilters,
} from "@/lib/validations/product";

// ────────────────────────────────────────────────────────────
// TYPES
// ────────────────────────────────────────────────────────────
export type ProductRow = {
  id: string;
  name: string;
  sku: string;
  barcode: string | null;
  brand: string | null;
  category_id: string | null;
  category_name: string | null;
  description: string | null;
  purchase_price: number;
  selling_price: number;
  gst_percentage: number;
  current_stock: number;
  minimum_stock: number;
  warranty_months: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ProductListResult = {
  rows: ProductRow[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type CategoryOption = {
  id: string;
  name: string;
};

type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string };

// ────────────────────────────────────────────────────────────
// HELPER: Auth + shop_id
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
// LIST (with filters, search, pagination)
// ────────────────────────────────────────────────────────────
export async function listProductsAction(
  filters: Partial<ProductFilters> = {}
): Promise<ActionResult<ProductListResult>> {
  const parsed = productFiltersSchema.safeParse(filters);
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

  const { q, categoryId, status, stock, sort, page, pageSize } = parsed.data;

  // Build query
  let query = supabase
    .from("products")
    .select(
      `
      id, name, sku, barcode, brand, category_id, description,
      purchase_price, selling_price, gst_percentage,
      current_stock, minimum_stock, warranty_months,
      is_active, created_at, updated_at,
      categories:category_id (name)
    `,
      { count: "exact" }
    )
    .eq("shop_id", shopId);

  // Search
  if (q && q.trim().length > 0) {
    const search = `%${q.trim()}%`;
    query = query.or(
      `name.ilike.${search},sku.ilike.${search},barcode.ilike.${search},brand.ilike.${search}`
    );
  }

  // Category filter
  if (categoryId && categoryId.length > 0) {
    query = query.eq("category_id", categoryId);
  }

  // Status filter
  if (status === "active") query = query.eq("is_active", true);
  if (status === "inactive") query = query.eq("is_active", false);

  // Stock filter
  if (stock === "in_stock") {
    query = query.gt("current_stock", 0);
  } else if (stock === "low_stock") {
    query = query.gt("current_stock", 0).lte("current_stock", 5);
  } else if (stock === "out_of_stock") {
    query = query.eq("current_stock", 0);
  }

  // Sort
  switch (sort) {
    case "name_asc":
      query = query.order("name", { ascending: true });
      break;
    case "name_desc":
      query = query.order("name", { ascending: false });
      break;
    case "price_asc":
      query = query.order("selling_price", { ascending: true });
      break;
    case "price_desc":
      query = query.order("selling_price", { ascending: false });
      break;
    case "stock_asc":
      query = query.order("current_stock", { ascending: true });
      break;
    case "stock_desc":
      query = query.order("current_stock", { ascending: false });
      break;
    case "newest":
    default:
      query = query.order("created_at", { ascending: false });
      break;
  }

  // Pagination
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);

  const { data, error, count } = await query;

  if (error) {
    return { success: false, error: "Failed to load products" };
  }

  const rows: ProductRow[] = (data ?? []).map((row: any) => ({
    id: row.id,
    name: row.name,
    sku: row.sku,
    barcode: row.barcode,
    brand: row.brand,
    category_id: row.category_id,
    category_name: row.categories?.name ?? null,
    description: row.description,
    purchase_price: Number(row.purchase_price),
    selling_price: Number(row.selling_price),
    gst_percentage: Number(row.gst_percentage),
    current_stock: row.current_stock,
    minimum_stock: row.minimum_stock,
    warranty_months: row.warranty_months ?? 0,
    is_active: row.is_active,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }));

  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return {
    success: true,
    data: { rows, totalCount, page, pageSize, totalPages },
  };
}

// ────────────────────────────────────────────────────────────
// GET ONE (for edit dialog)
// ────────────────────────────────────────────────────────────
export async function getProductByIdAction(
  id: string
): Promise<ActionResult<ProductRow>> {
  if (!id) return { success: false, error: "Missing product ID" };

  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  const { data, error } = await supabase
    .from("products")
    .select(
      `
      id, name, sku, barcode, brand, category_id, description,
      purchase_price, selling_price, gst_percentage,
      current_stock, minimum_stock, warranty_months,
      is_active, created_at, updated_at,
      categories:category_id (name)
    `
    )
    .eq("id", id)
    .eq("shop_id", shopId)
    .single();

  if (error || !data) {
    return { success: false, error: "Product not found" };
  }

  const row: ProductRow = {
    id: data.id,
    name: data.name,
    sku: data.sku,
    barcode: data.barcode,
    brand: data.brand,
    category_id: data.category_id,
    category_name: (data.categories as any)?.name ?? null,
    description: data.description,
    purchase_price: Number(data.purchase_price),
    selling_price: Number(data.selling_price),
    gst_percentage: Number(data.gst_percentage),
    current_stock: data.current_stock,
    minimum_stock: data.minimum_stock,
    warranty_months: data.warranty_months ?? 0,
    is_active: data.is_active,
    created_at: data.created_at,
    updated_at: data.updated_at,
  };

  return { success: true, data: row };
}

// ────────────────────────────────────────────────────────────
// CATEGORY OPTIONS (for dropdowns)
// ────────────────────────────────────────────────────────────
export async function listCategoryOptionsAction(): Promise<
  ActionResult<CategoryOption[]>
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
// CREATE
// ────────────────────────────────────────────────────────────
export async function createProductAction(
  input: ProductInput
): Promise<ActionResult<ProductRow>> {
  const parsed = productSchema.safeParse(input);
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

  // Normalize nullable fields
  const barcode = d.barcode && d.barcode.length > 0 ? d.barcode : null;
  const brand = d.brand && d.brand.length > 0 ? d.brand : null;
  const description =
    d.description && d.description.length > 0 ? d.description : null;
  const categoryId =
    d.categoryId && d.categoryId.length > 0 ? d.categoryId : null;

  // ── Step 1: Insert product with stock = 0 ──
  const { data: product, error: insertError } = await supabase
    .from("products")
    .insert({
      shop_id: shopId,
      name: d.name,
      sku: d.sku,
      barcode,
      brand,
      category_id: categoryId,
      description,
      purchase_price: d.purchasePrice,
      selling_price: d.sellingPrice,
      gst_percentage: d.gstPercentage,
      current_stock: 0, // will be set via inventory transaction below
      minimum_stock: d.minimumStock,
      warranty_months: d.warrantyMonths,
      is_active: d.isActive,
    })
    .select()
    .single();

  if (insertError) {
    if (insertError.code === "23505") {
      return {
        success: false,
        error: "A product with this SKU already exists",
      };
    }
    return { success: false, error: "Failed to create product" };
  }

  // ── Step 2: If initial stock > 0, record inventory transaction ──
  if (d.initialStock > 0) {
    const { error: txnError } = await supabase.rpc(
      "record_inventory_transaction",
      {
        p_product_id: product.id,
        p_type: "ADJUSTMENT",
        p_quantity: d.initialStock,
        p_reference_type: "product_create",
        p_reference_id: product.id,
        p_reason: "Initial stock on product creation",
      }
    );

    if (txnError) {
      // Rollback product — but Supabase doesn't have explicit rollback in JS,
      // so we soft-fail by deactivating. Real atomic transactions would need
      // a single Postgres function; this is a pragmatic V1 approach.
      await supabase
        .from("products")
        .update({ is_active: false })
        .eq("id", product.id);

      return {
        success: false,
        error:
          "Product created but initial stock failed. Product has been deactivated — please contact support.",
      };
    }
  }

  // Fetch fresh row with the updated stock
  const freshResult = await getProductByIdAction(product.id);
  if (!freshResult.success) {
    return { success: false, error: "Product created but could not reload" };
  }

  revalidatePath("/products");
  revalidatePath("/dashboard");

  return { success: true, data: freshResult.data };
}

// ────────────────────────────────────────────────────────────
// UPDATE (no stock changes — that's via inventory transactions)
// ────────────────────────────────────────────────────────────
export async function updateProductAction(
  input: ProductUpdateInput
): Promise<ActionResult<ProductRow>> {
  const parsed = productUpdateSchema.safeParse(input);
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

  const barcode = d.barcode && d.barcode.length > 0 ? d.barcode : null;
  const brand = d.brand && d.brand.length > 0 ? d.brand : null;
  const description =
    d.description && d.description.length > 0 ? d.description : null;
  const categoryId =
    d.categoryId && d.categoryId.length > 0 ? d.categoryId : null;

  const { error: updateError } = await supabase
    .from("products")
    .update({
      name: d.name,
      sku: d.sku,
      barcode,
      brand,
      category_id: categoryId,
      description,
      purchase_price: d.purchasePrice,
      selling_price: d.sellingPrice,
      gst_percentage: d.gstPercentage,
      minimum_stock: d.minimumStock,
      warranty_months: d.warrantyMonths,
      is_active: d.isActive,
      // NOTE: current_stock is NOT updated here — only via inventory txns.
    })
    .eq("id", d.id)
    .eq("shop_id", shopId);

  if (updateError) {
    if (updateError.code === "23505") {
      return {
        success: false,
        error: "A product with this SKU already exists",
      };
    }
    if (updateError.code === "PGRST116") {
      return { success: false, error: "Product not found" };
    }
    return { success: false, error: "Failed to update product" };
  }

  const freshResult = await getProductByIdAction(d.id);
  if (!freshResult.success) {
    return { success: false, error: "Product updated but could not reload" };
  }

  revalidatePath("/products");
  revalidatePath("/dashboard");

  return { success: true, data: freshResult.data };
}

// ────────────────────────────────────────────────────────────
// TOGGLE ACTIVE
// ────────────────────────────────────────────────────────────
export async function toggleProductActiveAction(
  input: ProductToggleInput
): Promise<ActionResult<ProductRow>> {
  const parsed = productToggleSchema.safeParse(input);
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

  const { id, isActive } = parsed.data;

  const { error } = await supabase
    .from("products")
    .update({ is_active: isActive })
    .eq("id", id)
    .eq("shop_id", shopId);

  if (error) {
    return { success: false, error: "Failed to update product" };
  }

  const freshResult = await getProductByIdAction(id);
  if (!freshResult.success) {
    return { success: false, error: "Product updated but could not reload" };
  }

  revalidatePath("/products");
  revalidatePath("/dashboard");

  return { success: true, data: freshResult.data };
}