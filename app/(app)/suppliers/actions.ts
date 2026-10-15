"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import {
  supplierSchema,
  supplierUpdateSchema,
  supplierToggleSchema,
  supplierFiltersSchema,
  type SupplierInput,
  type SupplierUpdateInput,
  type SupplierToggleInput,
  type SupplierFilters,
} from "@/lib/validations/supplier";

export type SupplierRow = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  gstin: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type SupplierListResult = {
  rows: SupplierRow[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string };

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

export async function listSuppliersAction(
  filters: Partial<SupplierFilters> = {}
): Promise<ActionResult<SupplierListResult>> {
  const parsed = supplierFiltersSchema.safeParse(filters);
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

  const { q, status, sort, page, pageSize } = parsed.data;

  let query = supabase
    .from("suppliers")
    .select("*", { count: "exact" })
    .eq("shop_id", shopId);

  if (q && q.trim().length > 0) {
    const search = `%${q.trim()}%`;
    query = query.or(
      `name.ilike.${search},phone.ilike.${search},email.ilike.${search},gstin.ilike.${search}`
    );
  }

  if (status === "active") query = query.eq("is_active", true);
  if (status === "inactive") query = query.eq("is_active", false);

  switch (sort) {
    case "name_asc":
      query = query.order("name", { ascending: true });
      break;
    case "name_desc":
      query = query.order("name", { ascending: false });
      break;
    case "oldest":
      query = query.order("created_at", { ascending: true });
      break;
    case "newest":
    default:
      query = query.order("created_at", { ascending: false });
      break;
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);

  const { data, error, count } = await query;

  if (error) {
    return { success: false, error: "Failed to load suppliers" };
  }

  const rows: SupplierRow[] = (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email,
    address: row.address,
    gstin: row.gstin,
    notes: row.notes,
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

export async function getSupplierByIdAction(
  id: string
): Promise<ActionResult<SupplierRow>> {
  if (!id) return { success: false, error: "Missing supplier ID" };

  const { error: authError, supabase, shopId } = await getAuthContext();
  if (authError || !supabase || !shopId) {
    return { success: false, error: authError ?? "Auth failed" };
  }

  const { data, error } = await supabase
    .from("suppliers")
    .select("*")
    .eq("id", id)
    .eq("shop_id", shopId)
    .single();

  if (error || !data) {
    return { success: false, error: "Supplier not found" };
  }

  return {
    success: true,
    data: {
      id: data.id,
      name: data.name,
      phone: data.phone,
      email: data.email,
      address: data.address,
      gstin: data.gstin,
      notes: data.notes,
      is_active: data.is_active,
      created_at: data.created_at,
      updated_at: data.updated_at,
    },
  };
}

export async function createSupplierAction(
  input: SupplierInput
): Promise<ActionResult<SupplierRow>> {
  const parsed = supplierSchema.safeParse(input);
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

  const { data, error } = await supabase
    .from("suppliers")
    .insert({
      shop_id: shopId,
      name: d.name,
      phone: d.phone,
      email: d.email && d.email.length > 0 ? d.email : null,
      address: d.address && d.address.length > 0 ? d.address : null,
      gstin: d.gstin && d.gstin.length > 0 ? d.gstin.toUpperCase() : null,
      notes: d.notes && d.notes.length > 0 ? d.notes : null,
      is_active: d.isActive,
    })
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      return {
        success: false,
        error: "A supplier with this phone number already exists",
      };
    }
    return { success: false, error: "Failed to create supplier" };
  }

  revalidatePath("/suppliers");
  revalidatePath("/dashboard");

  return { success: true, data };
}

export async function updateSupplierAction(
  input: SupplierUpdateInput
): Promise<ActionResult<SupplierRow>> {
  const parsed = supplierUpdateSchema.safeParse(input);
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

  const { data, error } = await supabase
    .from("suppliers")
    .update({
      name: d.name,
      phone: d.phone,
      email: d.email && d.email.length > 0 ? d.email : null,
      address: d.address && d.address.length > 0 ? d.address : null,
      gstin: d.gstin && d.gstin.length > 0 ? d.gstin.toUpperCase() : null,
      notes: d.notes && d.notes.length > 0 ? d.notes : null,
      is_active: d.isActive,
    })
    .eq("id", d.id)
    .eq("shop_id", shopId)
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      return {
        success: false,
        error: "A supplier with this phone number already exists",
      };
    }
    if (error.code === "PGRST116") {
      return { success: false, error: "Supplier not found" };
    }
    return { success: false, error: "Failed to update supplier" };
  }

  revalidatePath("/suppliers");

  return { success: true, data };
}

export async function toggleSupplierActiveAction(
  input: SupplierToggleInput
): Promise<ActionResult<SupplierRow>> {
  const parsed = supplierToggleSchema.safeParse(input);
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
    .from("suppliers")
    .update({ is_active: isActive })
    .eq("id", id)
    .eq("shop_id", shopId)
    .select()
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return { success: false, error: "Supplier not found" };
    }
    return { success: false, error: "Failed to update supplier" };
  }

  revalidatePath("/suppliers");

  return { success: true, data };
}