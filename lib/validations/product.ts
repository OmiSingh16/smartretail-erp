import { z } from "zod";

// ────────────────────────────────────────────────────────────
// HELPER: Coerce string → number with validation
// Forms send strings; DB expects numbers. This bridges that.
// ────────────────────────────────────────────────────────────
const numericField = (opts: {
  field: string;
  min?: number;
  max?: number;
  integer?: boolean;
}) =>
  z.coerce
    .number({
      invalid_type_error: `${opts.field} must be a number`,
    })
    .refine((v) => !isNaN(v), {
      message: `${opts.field} is required`,
    })
    .refine((v) => (opts.integer ? Number.isInteger(v) : true), {
      message: `${opts.field} must be a whole number`,
    })
    .refine((v) => (opts.min !== undefined ? v >= opts.min : true), {
      message: `${opts.field} must be at least ${opts.min}`,
    })
    .refine((v) => (opts.max !== undefined ? v <= opts.max : true), {
      message: `${opts.field} cannot exceed ${opts.max}`,
    });

// ────────────────────────────────────────────────────────────
// BASE PRODUCT SHAPE (no cross-field refinements)
// We keep this separate so .extend() works for updates.
// ────────────────────────────────────────────────────────────
const productBaseSchema = z.object({
  name: z
    .string()
    .min(2, "Product name must be at least 2 characters")
    .max(200, "Product name is too long")
    .trim(),

  sku: z
    .string()
    .min(2, "SKU must be at least 2 characters")
    .max(60, "SKU is too long")
    .trim()
    .toUpperCase(),

  barcode: z
    .string()
    .max(60, "Barcode is too long")
    .trim()
    .optional()
    .or(z.literal("")),

  brand: z
    .string()
    .max(80, "Brand name is too long")
    .trim()
    .optional()
    .or(z.literal("")),

  categoryId: z
    .string()
    .uuid("Invalid category")
    .nullable()
    .optional()
    .or(z.literal("")),

  description: z
    .string()
    .max(1000, "Description is too long")
    .trim()
    .optional()
    .or(z.literal("")),

  purchasePrice: numericField({
    field: "Purchase price",
    min: 0,
  }),

  sellingPrice: numericField({
    field: "Selling price",
    min: 0,
  }),

  gstPercentage: numericField({
    field: "GST %",
    min: 0,
    max: 100,
  }),

  initialStock: numericField({
    field: "Initial stock",
    min: 0,
    integer: true,
  }),

  minimumStock: numericField({
    field: "Minimum stock",
    min: 0,
    integer: true,
  }),

  warrantyMonths: numericField({
    field: "Warranty",
    min: 0,
    integer: true,
  }),

  isActive: z.boolean(),
});

// ────────────────────────────────────────────────────────────
// CREATE SCHEMA (with cross-field checks)
// ────────────────────────────────────────────────────────────
export const productSchema = productBaseSchema.refine(
  (data) => data.sellingPrice >= data.purchasePrice,
  {
    message: "Selling price cannot be lower than purchase price",
    path: ["sellingPrice"],
  }
);

export type ProductInput = z.infer<typeof productSchema>;

// ────────────────────────────────────────────────────────────
// UPDATE SCHEMA (same rules + id)
// Note: initialStock is NOT editable after creation — stock
// changes flow through inventory transactions only.
// ────────────────────────────────────────────────────────────
export const productUpdateSchema = productBaseSchema
  .omit({ initialStock: true })
  .extend({
    id: z.string().uuid("Invalid product ID"),
  })
  .refine((data) => data.sellingPrice >= data.purchasePrice, {
    message: "Selling price cannot be lower than purchase price",
    path: ["sellingPrice"],
  });

export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;

// ────────────────────────────────────────────────────────────
// TOGGLE ACTIVE
// ────────────────────────────────────────────────────────────
export const productToggleSchema = z.object({
  id: z.string().uuid("Invalid product ID"),
  isActive: z.boolean(),
});

export type ProductToggleInput = z.infer<typeof productToggleSchema>;

// ────────────────────────────────────────────────────────────
// PRODUCT LIST FILTERS (URL search params)
// ────────────────────────────────────────────────────────────
export const productFiltersSchema = z.object({
  q: z.string().trim().optional().default(""),
  categoryId: z.string().uuid().optional().or(z.literal("")),
  status: z.enum(["all", "active", "inactive"]).optional().default("all"),
  stock: z
    .enum(["all", "in_stock", "low_stock", "out_of_stock"])
    .optional()
    .default("all"),
  sort: z
    .enum(["name_asc", "name_desc", "price_asc", "price_desc", "stock_asc", "stock_desc", "newest"])
    .optional()
    .default("newest"),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(5).max(100).optional().default(20),
});

export type ProductFilters = z.infer<typeof productFiltersSchema>;