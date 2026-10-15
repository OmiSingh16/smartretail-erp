import { z } from "zod";

// ────────────────────────────────────────────────────────────
// CUSTOMER SCHEMA
// ────────────────────────────────────────────────────────────
export const customerSchema = z.object({
  name: z
    .string()
    .min(2, "Customer name must be at least 2 characters")
    .max(120, "Customer name is too long")
    .trim(),

  phone: z
    .string()
    .min(6, "Phone must be at least 6 characters")
    .max(20, "Phone is too long")
    .trim()
    // Indian phone numbers: digits, +, -, spaces allowed
    .regex(
      /^[0-9+\-\s()]+$/,
      "Phone can only contain digits, +, -, spaces, or parentheses"
    ),

  email: z
    .string()
    .email("Enter a valid email")
    .trim()
    .max(160)
    .optional()
    .or(z.literal("")),

  address: z
    .string()
    .max(500, "Address is too long")
    .trim()
    .optional()
    .or(z.literal("")),

  gstin: z
    .string()
    .trim()
    .max(20, "GSTIN is too long")
    .optional()
    .or(z.literal("")),

  notes: z
    .string()
    .max(1000, "Notes are too long")
    .trim()
    .optional()
    .or(z.literal("")),

  isActive: z.boolean(),
});

export type CustomerInput = z.infer<typeof customerSchema>;

// ────────────────────────────────────────────────────────────
// UPDATE
// ────────────────────────────────────────────────────────────
export const customerUpdateSchema = customerSchema.extend({
  id: z.string().uuid("Invalid customer ID"),
});

export type CustomerUpdateInput = z.infer<typeof customerUpdateSchema>;

// ────────────────────────────────────────────────────────────
// TOGGLE
// ────────────────────────────────────────────────────────────
export const customerToggleSchema = z.object({
  id: z.string().uuid("Invalid customer ID"),
  isActive: z.boolean(),
});

export type CustomerToggleInput = z.infer<typeof customerToggleSchema>;

// ────────────────────────────────────────────────────────────
// FILTERS
// ────────────────────────────────────────────────────────────
export const customerFiltersSchema = z.object({
  q: z.string().trim().optional().default(""),
  status: z.enum(["all", "active", "inactive"]).optional().default("all"),
  sort: z
    .enum(["name_asc", "name_desc", "newest", "oldest"])
    .optional()
    .default("newest"),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(5).max(100).optional().default(20),
});

export type CustomerFilters = z.infer<typeof customerFiltersSchema>;