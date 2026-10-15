import { z } from "zod";

export const supplierSchema = z.object({
  name: z
    .string()
    .min(2, "Supplier name must be at least 2 characters")
    .max(120, "Supplier name is too long")
    .trim(),

  phone: z
    .string()
    .min(6, "Phone must be at least 6 characters")
    .max(20, "Phone is too long")
    .trim()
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

export type SupplierInput = z.infer<typeof supplierSchema>;

export const supplierUpdateSchema = supplierSchema.extend({
  id: z.string().uuid("Invalid supplier ID"),
});

export type SupplierUpdateInput = z.infer<typeof supplierUpdateSchema>;

export const supplierToggleSchema = z.object({
  id: z.string().uuid("Invalid supplier ID"),
  isActive: z.boolean(),
});

export type SupplierToggleInput = z.infer<typeof supplierToggleSchema>;

export const supplierFiltersSchema = z.object({
  q: z.string().trim().optional().default(""),
  status: z.enum(["all", "active", "inactive"]).optional().default("all"),
  sort: z
    .enum(["name_asc", "name_desc", "newest", "oldest"])
    .optional()
    .default("newest"),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(5).max(100).optional().default(20),
});

export type SupplierFilters = z.infer<typeof supplierFiltersSchema>;