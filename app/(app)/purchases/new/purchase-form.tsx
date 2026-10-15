"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Loader2,
  Plus,
  Save,
  Truck,
  IndianRupee,
  Package,
  ArrowLeft,
} from "lucide-react";

import { ClayCard } from "@/components/shared/clay-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/currency";
import { calculateLineTotal } from "@/lib/validations/purchase";
import {
  createPurchaseAction,
  type ProductOption,
  type SupplierOption,
} from "../actions";
import { LineItemRow, type LineItemDraft } from "./line-item-row";

interface PurchaseFormProps {
  suppliers: SupplierOption[];
  products: ProductOption[];
}

const PAYMENT_METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "UPI", label: "UPI" },
  { value: "CARD", label: "Card" },
  { value: "BANK_TRANSFER", label: "Bank transfer" },
  { value: "CHEQUE", label: "Cheque" },
  { value: "CREDIT", label: "Credit (pay later)" },
];

function todayISO(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function newLine(): LineItemDraft {
  return {
    uid:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : Math.random().toString(36).slice(2),
    productId: "",
    quantity: "1",
    unitPrice: "",
    gstPercentage: "",
    discount: "0",
  };
}

export function PurchaseForm({ suppliers, products }: PurchaseFormProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  // Header fields
  const [supplierId, setSupplierId] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(todayISO());
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [notes, setNotes] = useState("");

  // Line items
  const [items, setItems] = useState<LineItemDraft[]>([newLine()]);

  // Payment
  const [paidAmount, setPaidAmount] = useState("");

  // Field-level errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  // ────────────────────────────────────────────────────────────
  // Computed totals
  // ────────────────────────────────────────────────────────────
  const totals = useMemo(() => {
    let subtotal = 0;
    let discount = 0;
    let gst = 0;
    let grandTotal = 0;

    const perLine: Record<string, number> = {};

    for (const item of items) {
      const qty = parseFloat(item.quantity) || 0;
      const price = parseFloat(item.unitPrice) || 0;
      const gstPct = parseFloat(item.gstPercentage) || 0;
      const disc = parseFloat(item.discount) || 0;

      const line = calculateLineTotal({
        quantity: qty,
        unitPrice: price,
        gstPercentage: gstPct,
        discount: disc,
      });

      perLine[item.uid] = line.lineTotal;
      subtotal += line.lineSubtotal;
      discount += disc;
      gst += line.lineGst;
      grandTotal += line.lineTotal;
    }

    return { subtotal, discount, gst, grandTotal, perLine };
  }, [items]);

  const paid = parseFloat(paidAmount) || 0;
  const due = Math.max(0, totals.grandTotal - paid);

  // ────────────────────────────────────────────────────────────
  // Item operations
  // ────────────────────────────────────────────────────────────
  const handleItemChange = (uid: string, patch: Partial<LineItemDraft>) => {
    setItems((prev) =>
      prev.map((it) => (it.uid === uid ? { ...it, ...patch } : it))
    );
  };

  const handleAddItem = () => {
    setItems((prev) => [...prev, newLine()]);
  };

  const handleRemoveItem = (uid: string) => {
    setItems((prev) => (prev.length <= 1 ? prev : prev.filter((x) => x.uid !== uid)));
  };

  // Products already chosen (for disable in dropdowns)
  const usedProductIds = items.map((i) => i.productId).filter(Boolean);

  // ────────────────────────────────────────────────────────────
  // Validation
  // ────────────────────────────────────────────────────────────
  const validate = (): boolean => {
    const errs: Record<string, string> = {};

    if (!supplierId) errs.supplierId = "Select a supplier";
    if (!invoiceNumber.trim()) errs.invoiceNumber = "Invoice number is required";
    if (!purchaseDate) errs.purchaseDate = "Date is required";

    if (items.length === 0) {
      errs.items = "Add at least one item";
    }

    items.forEach((item, idx) => {
      if (!item.productId) errs[`item.${idx}.productId`] = "Select product";
      const qty = parseFloat(item.quantity);
      if (!qty || qty <= 0 || !Number.isInteger(qty)) {
        errs[`item.${idx}.quantity`] = "Qty > 0";
      }
      const price = parseFloat(item.unitPrice);
      if (isNaN(price) || price < 0) errs[`item.${idx}.unitPrice`] = "Invalid";
      const gstPct = parseFloat(item.gstPercentage);
      if (isNaN(gstPct) || gstPct < 0 || gstPct > 100)
        errs[`item.${idx}.gstPercentage`] = "0-100";
      const disc = parseFloat(item.discount);
      if (isNaN(disc) || disc < 0) errs[`item.${idx}.discount`] = "Invalid";
    });

    // Duplicate products
    const dup = usedProductIds.length !== new Set(usedProductIds).size;
    if (dup) errs.items = "Same product appears more than once";

    if (paid > totals.grandTotal) {
      errs.paidAmount = "Paid cannot exceed grand total";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // ────────────────────────────────────────────────────────────
  // Submit
  // ────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!validate()) {
      toast.error("Please fix the errors and try again");
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        supplierId,
        invoiceNumber: invoiceNumber.trim(),
        purchaseDate,
        items: items.map((it) => ({
          productId: it.productId,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          gstPercentage: it.gstPercentage,
          discount: it.discount || "0",
        })),
        paidAmount: paidAmount || "0",
        paymentMethod: paymentMethod as any,
        notes: notes.trim(),
      };

      const result = await createPurchaseAction(payload as any);

      if (!result.success) {
        toast.error(result.error);
        setSubmitting(false);
        return;
      }

      toast.success(`Purchase ${result.data.invoiceNumber} saved`);
      router.push(`/purchases/${result.data.id}`);
    } catch {
      toast.error("Something went wrong. Please try again.");
      setSubmitting(false);
    }
  };

  // ────────────────────────────────────────────────────────────
  // Render
  // ────────────────────────────────────────────────────────────
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* ── Header card ── */}
      <ClayCard padding="lg" className="space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center">
              <Truck className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Purchase details
              </h2>
              <p className="text-xs text-muted-foreground">
                Supplier, invoice and date
              </p>
            </div>
          </div>

          <button
  type="button"
  onClick={() => router.push("/purchases")}
  style={{
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "36px",
    height: "36px",
    borderRadius: "8px",
    border: "none",
    background: "#0B1220",
    color: "#F5EFE0",
    cursor: "pointer",
    transition: "background 0.2s ease",
  }}
  onMouseEnter={(e) => {
    e.currentTarget.style.background = "#1a2333";
  }}
  onMouseLeave={(e) => {
    e.currentTarget.style.background = "#0B1220";
  }}
>
  <ArrowLeft style={{ width: "16px", height: "16px" }} />
</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5 md:col-span-1">
            <Label>Supplier</Label>
            <Select
              value={supplierId || "none"}
              onValueChange={(v) => setSupplierId(v === "none" ? "" : v || "")}
            >
              <SelectTrigger
                className={cn(
                  "clay-subtle h-10 border-0 text-sm",
                  errors.supplierId && "ring-1 ring-destructive"
                )}
              >
                <SelectValue placeholder="Select supplier" />
              </SelectTrigger>
              <SelectContent className="clay-strong border-white/10 max-h-[300px]">
                <SelectItem value="none">Select supplier</SelectItem>
                {suppliers.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    <div className="flex flex-col items-start">
                      <span className="text-sm">{s.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {s.phone}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.supplierId && (
              <p className="text-xs text-destructive">{errors.supplierId}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="p-inv">Invoice number</Label>
            <Input
              id="p-inv"
              placeholder="e.g. SD/2025/1234"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              className={cn(
                "clay-subtle h-10 border-0 text-sm",
                errors.invoiceNumber && "ring-1 ring-destructive"
              )}
            />
            {errors.invoiceNumber && (
              <p className="text-xs text-destructive">{errors.invoiceNumber}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="p-date">Purchase date</Label>
            <Input
              id="p-date"
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className={cn(
                "clay-subtle h-10 border-0 text-sm tabular-nums",
                errors.purchaseDate && "ring-1 ring-destructive"
              )}
            />
            {errors.purchaseDate && (
              <p className="text-xs text-destructive">{errors.purchaseDate}</p>
            )}
          </div>
        </div>
      </ClayCard>

      {/* ── Items card ── */}
      <ClayCard padding="lg" className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-primary/15 border border-primary/25 flex items-center justify-center">
              <Package className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Items</h2>
              <p className="text-xs text-muted-foreground">
                Add products purchased from this supplier
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddItem}
            className="h-9 text-xs !text-ivory hover:!text-ivory hover:bg-white/5 border-white/15 bg-transparent"
          >
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            Add item
          </Button>
        </div>

        <Separator className="bg-white/5" />

        {/* Header row (desktop) */}
        <div className="hidden md:grid grid-cols-12 gap-2 text-[10px] uppercase tracking-wider text-muted-foreground font-medium px-1">
          <div className="col-span-4">Product</div>
          <div className="col-span-2">Qty</div>
          <div className="col-span-2">Price</div>
          <div className="col-span-1">GST %</div>
          <div className="col-span-1">Disc</div>
          <div className="col-span-1 text-right">Total</div>
          <div className="col-span-1" />
        </div>

        {errors.items && (
          <p className="text-xs text-destructive px-1">{errors.items}</p>
        )}

        <div className="divide-y divide-white/5">
          {items.map((item, idx) => (
            <LineItemRow
              key={item.uid}
              item={item}
              products={products}
              usedProductIds={usedProductIds}
              onChange={handleItemChange}
              onRemove={handleRemoveItem}
              canRemove={items.length > 1}
              lineTotal={totals.perLine[item.uid] ?? 0}
              errors={{
                productId: errors[`item.${idx}.productId`],
                quantity: errors[`item.${idx}.quantity`],
                unitPrice: errors[`item.${idx}.unitPrice`],
                gstPercentage: errors[`item.${idx}.gstPercentage`],
                discount: errors[`item.${idx}.discount`],
              }}
            />
          ))}
        </div>
      </ClayCard>

      {/* ── Totals + payment ── */}
      <ClayCard padding="lg" className="space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: payment + notes */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-primary/15 border border-primary/25 flex items-center justify-center">
                <IndianRupee className="h-4 w-4 text-primary" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Payment
                </h2>
                <p className="text-xs text-muted-foreground">
                  How much did you pay?
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="p-method">Method</Label>
                <Select
                  value={paymentMethod}
                  onValueChange={(v) => setPaymentMethod(v || "CASH")}
                >
                  <SelectTrigger className="clay-subtle h-10 border-0 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="clay-strong border-white/10">
                    {PAYMENT_METHODS.map((m) => (
                      <SelectItem key={m.value} value={m.value}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-paid">Paid amount</Label>
                <Input
                  id="p-paid"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  className={cn(
                    "clay-subtle h-10 border-0 tabular-nums text-sm",
                    errors.paidAmount && "ring-1 ring-destructive"
                  )}
                />
                {errors.paidAmount && (
                  <p className="text-xs text-destructive">
                    {errors.paidAmount}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-notes">
                Notes{" "}
                <span className="text-xs text-muted-foreground font-normal">
                  (optional)
                </span>
              </Label>
              <Input
                id="p-notes"
                placeholder="Any special note about this purchase"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="clay-subtle h-10 border-0 text-sm"
              />
            </div>
          </div>

          {/* Right: totals breakdown */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="tabular-nums text-foreground">
                {formatCurrency(totals.subtotal)}
              </span>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Discount</span>
              <span className="tabular-nums text-foreground">
                − {formatCurrency(totals.discount)}
              </span>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">GST</span>
              <span className="tabular-nums text-foreground">
                + {formatCurrency(totals.gst)}
              </span>
            </div>

            <Separator className="bg-white/10 my-1" />

            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-foreground">
                Grand total
              </span>
              <span className="text-xl font-semibold tabular-nums text-primary">
                {formatCurrency(totals.grandTotal)}
              </span>
            </div>

            <div className="flex items-center justify-between text-sm pt-1">
              <span className="text-muted-foreground">Paid</span>
              <span className="tabular-nums text-foreground">
                {formatCurrency(paid)}
              </span>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span
                className={cn(
                  "font-medium",
                  due > 0 ? "text-warning" : "text-muted-foreground"
                )}
              >
                {due > 0 ? "Due to supplier" : "Fully paid"}
              </span>
              <span
                className={cn(
                  "tabular-nums font-medium",
                  due > 0 ? "text-warning" : "text-success"
                )}
              >
                {formatCurrency(due)}
              </span>
            </div>
          </div>
        </div>

        <Separator className="bg-white/5" />

        {/* Actions */}
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/purchases")}
            disabled={submitting}
            className="border-white/15 !text-ivory hover:!text-ivory hover:bg-white/5 bg-transparent"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={submitting}
            className="glow-gold-sm"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving purchase...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save purchase
              </>
            )}
          </Button>
        </div>
      </ClayCard>
    </form>
  );
}