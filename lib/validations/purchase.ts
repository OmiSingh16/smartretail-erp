import { z } from "zod";

// ────────────────────────────────────────────────────────────
// PURCHASE ITEM SCHEMA
// ────────────────────────────────────────────────────────────
export const purchaseItemSchema = z.object({
  productId: z.string().uuid("Select a valid product"),
  quantity: z.coerce
    .number({
      invalid_type_error: "Quantity must be a number",
    })
    .int("Quantity must be a whole number")
    .positive("Quantity must be greater than 0")
    .max(1_000_000, "Quantity is too large"),

  unitPrice: z.coerce
    .number({
      invalid_type_error: "Unit price must be a number",
    })
    .nonnegative("Unit price cannot be negative"),

  gstPercentage: z.coerce
    .number({
      invalid_type_error: "GST must be a number",
    })
    .min(0, "GST cannot be negative")
    .max(100, "GST cannot exceed 100%"),

  discount: z.coerce
    .number({
      invalid_type_error: "Discount must be a number",
    })
    .nonnegative("Discount cannot be negative")
    .default(0),
});

export type PurchaseItemInput = z.infer<typeof purchaseItemSchema>;

// ────────────────────────────────────────────────────────────
// PURCHASE SCHEMA
// ────────────────────────────────────────────────────────────
export const purchaseSchema = z
  .object({
    supplierId: z.string().uuid("Select a supplier"),
    invoiceNumber: z
      .string()
      .min(1, "Invoice number is required")
      .max(80, "Invoice number is too long")
      .trim(),
    purchaseDate: z
      .string()
      .min(1, "Purchase date is required")
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format"),

    items: z
      .array(purchaseItemSchema)
      .min(1, "Add at least one item to the purchase")
      .max(100, "Too many items in a single purchase"),

    paidAmount: z.coerce
      .number({
        invalid_type_error: "Paid amount must be a number",
      })
      .nonnegative("Paid amount cannot be negative")
      .default(0),

    paymentMethod: z
      .enum(["CASH", "UPI", "CARD", "CREDIT", "BANK_TRANSFER", "CHEQUE"])
      .optional(),

    notes: z
      .string()
      .max(1000, "Notes are too long")
      .trim()
      .optional()
      .or(z.literal("")),
  })
  .refine(
    (data) => {
      // No duplicate products in the same purchase
      const ids = data.items.map((i) => i.productId);
      return new Set(ids).size === ids.length;
    },
    {
      message: "A product can appear only once per purchase",
      path: ["items"],
    }
  );

export type PurchaseInput = z.infer<typeof purchaseSchema>;

// ────────────────────────────────────────────────────────────
// FILTERS
// ────────────────────────────────────────────────────────────
export const purchaseFiltersSchema = z.object({
  q: z.string().trim().optional().default(""),
  supplierId: z.string().uuid().optional().or(z.literal("")),
  status: z
    .enum(["all", "paid", "partial", "due"])
    .optional()
    .default("all"),
  fromDate: z.string().optional().default(""),
  toDate: z.string().optional().default(""),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(5).max(100).optional().default(20),
});

export type PurchaseFilters = z.infer<typeof purchaseFiltersSchema>;

// ────────────────────────────────────────────────────────────
// LINE ITEM CALCULATION HELPER
// ────────────────────────────────────────────────────────────
export function calculateLineTotal(item: {
  quantity: number;
  unitPrice: number;
  gstPercentage: number;
  discount: number;
}) {
  const subtotal = item.quantity * item.unitPrice;
  const gst = Math.round(subtotal * (item.gstPercentage / 100) * 100) / 100;
  const total = subtotal - item.discount + gst;
  return {
    lineSubtotal: round2(subtotal),
    lineGst: round2(gst),
    lineTotal: round2(total),
  };
}

export function calculatePurchaseTotals(
  items: Array<{
    quantity: number;
    unitPrice: number;
    gstPercentage: number;
    discount: number;
  }>
) {
  let subtotal = 0;
  let discount = 0;
  let gst = 0;
  let grandTotal = 0;

  for (const item of items) {
    const line = calculateLineTotal(item);
    subtotal += line.lineSubtotal;
    discount += item.discount;
    gst += line.lineGst;
    grandTotal += line.lineTotal;
  }

  return {
    subtotal: round2(subtotal),
    discount: round2(discount),
    gst: round2(gst),
    grandTotal: round2(grandTotal),
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}