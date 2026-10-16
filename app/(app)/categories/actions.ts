"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import {
  categorySchema,
  categoryUpdateSchema,
  categoryToggleSchema,
  type CategoryInput,
  type CategoryUpdateInput,
  type CategoryToggleInput,
} from "@/lib/validations/category";

// ────────────────────────────────────────────────────────────
// TYPES
// ────────────────────────────────────────────────────────────
export type CategoryRow = {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  product_count?: number;
};

type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string };

// ────────────────────────────────────────────────────────────
// HELPER: Get current shop_id + verify auth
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

  if (!profile.is_active) {
    return { error: "Account is inactive" as const, supabase: null, shopId: null };
  }

  return { error: null, supabase, shopId: profile.shop_id };
}

// ────────────────────────────────────────────────────────────
// CREATE
// ────────────────────────────────────────────────────────────
export async function createCategoryAction(
  input: CategoryInput
): Promise<ActionResult<CategoryRow>> {
  // 1. Validate input
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  // 2. Auth check
  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  // 3. Insert
  const { data, error } = await supabase
    .from("categories")
    .insert({
      shop_id: shopId,
      name: parsed.data.name,
      description: parsed.data.description || null,
      is_active: parsed.data.isActive,
    })
    .select()
    .single();

  if (error) {
    // Unique constraint violation (shop_id, name)
    if (error.code === "23505") {
      return {
        success: false,
        error: "A category with this name already exists",
      };
    }
    return { success: false, error: "Failed to create category" };
  }

  // 4. Revalidate caches
  revalidatePath("/categories");
  revalidatePath("/products"); // category filter dropdown

  return { success: true, data };
}

// ────────────────────────────────────────────────────────────
// UPDATE
// ────────────────────────────────────────────────────────────
export async function updateCategoryAction(
  input: CategoryUpdateInput
): Promise<ActionResult<CategoryRow>> {
  const parsed = categoryUpdateSchema.safeParse(input);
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

  const { id, name, description, isActive } = parsed.data;

  // RLS will enforce shop_id match, but we also guard here for clarity
  const { data, error } = await supabase
    .from("categories")
    .update({
      name,
      description: description || null,
      is_active: isActive,
    })
    .eq("id", id)
    .eq("shop_id", shopId)
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      return {
        success: false,
        error: "A category with this name already exists",
      };
    }
    if (error.code === "PGRST116") {
      return { success: false, error: "Category not found" };
    }
    return { success: false, error: "Failed to update category" };
  }

  revalidatePath("/categories");
  revalidatePath("/products");

  return { success: true, data };
}

// ────────────────────────────────────────────────────────────
// TOGGLE ACTIVE (soft delete / restore)
// ────────────────────────────────────────────────────────────
export async function toggleCategoryActiveAction(
  input: CategoryToggleInput
): Promise<ActionResult<CategoryRow>> {
  const parsed = categoryToggleSchema.safeParse(input);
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

  const { data, error } = await supabase
    .from("categories")
    .update({ is_active: isActive })
    .eq("id", id)
    .eq("shop_id", shopId)
    .select()
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return { success: false, error: "Category not found" };
    }
    return { success: false, error: "Failed to update category" };
  }

  revalidatePath("/categories");
  revalidatePath("/products");

  return { success: true, data };
}

// ────────────────────────────────────────────────────────────
// LIST (with product counts)
// ────────────────────────────────────────────────────────────
export type CategoryFilters = {
  q?: string;
  status?: "all" | "active" | "inactive";
  sort?: "name_asc" | "name_desc" | "newest" | "oldest";
  includeInactive?: boolean;
};

export async function listCategoriesAction(
  opts: CategoryFilters = {}
): Promise<ActionResult<CategoryRow[]>> {
  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  const {
    q = "",
    status = "all",
    sort = "name_asc",
    includeInactive = false,
  } = opts;

  let query = supabase
    .from("categories")
    .select(
      `
      id,
      name,
      description,
      is_active,
      created_at,
      updated_at,
      products:products(count)
    `
    )
    .eq("shop_id", shopId);

  // Search
  if (q && q.trim().length > 0) {
    const search = `%${q.trim()}%`;
    query = query.or(`name.ilike.${search},description.ilike.${search}`);
  }

  // Status filter
  if (status === "active") {
    query = query.eq("is_active", true);
  } else if (status === "inactive") {
    query = query.eq("is_active", false);
  } else if (!includeInactive) {
    query = query.eq("is_active", true);
  }

  // Sort
  switch (sort) {
    case "name_desc":
      query = query.order("name", { ascending: false });
      break;
    case "newest":
      query = query.order("created_at", { ascending: false });
      break;
    case "oldest":
      query = query.order("created_at", { ascending: true });
      break;
    case "name_asc":
    default:
      query = query.order("name", { ascending: true });
      break;
  }

  const { data, error } = await query;

  if (error) {
    return { success: false, error: "Failed to load categories" };
  }

  const rows: CategoryRow[] = (data ?? []).map((row: any) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    is_active: row.is_active,
    created_at: row.created_at,
    updated_at: row.updated_at,
    product_count: row.products?.[0]?.count ?? 0,
  }));

  return { success: true, data: rows };
}