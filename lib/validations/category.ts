import { z } from "zod";

// ────────────────────────────────────────────────────────────
// CATEGORY SCHEMA
// Note: no .default() — forms provide explicit values.
// ────────────────────────────────────────────────────────────
export const categorySchema = z.object({
  name: z
    .string()
    .min(2, "Category name must be at least 2 characters")
    .max(60, "Category name is too long")
    .trim(),

  description: z
    .string()
    .max(500, "Description is too long")
    .trim()
    .optional()
    .or(z.literal("")),

  isActive: z.boolean(),
});

export type CategoryInput = z.infer<typeof categorySchema>;

// ────────────────────────────────────────────────────────────
// CATEGORY UPDATE SCHEMA
// ────────────────────────────────────────────────────────────
export const categoryUpdateSchema = categorySchema.extend({
  id: z.string().uuid("Invalid category ID"),
});

export type CategoryUpdateInput = z.infer<typeof categoryUpdateSchema>;

// ────────────────────────────────────────────────────────────
// TOGGLE ACTIVE SCHEMA
// ────────────────────────────────────────────────────────────
export const categoryToggleSchema = z.object({
  id: z.string().uuid("Invalid category ID"),
  isActive: z.boolean(),
});

export type CategoryToggleInput = z.infer<typeof categoryToggleSchema>;