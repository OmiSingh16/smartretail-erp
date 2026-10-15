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