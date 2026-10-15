"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Package, IndianRupee, Boxes } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import {
  productSchema,
  productUpdateSchema,
  type ProductInput,
} from "@/lib/validations/product";
import {
  createProductAction,
  updateProductAction,
  type CategoryOption,
  type ProductRow,
} from "./actions";

interface ProductFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: ProductRow | null;
  categories: CategoryOption[];
  onSuccess?: () => void;
}

// Field values as strings (RHF-friendly). Zod coerces them.
interface FormShape {
  name: string;
  sku: string;
  barcode: string;
  brand: string;
  categoryId: string;
  description: string;
  purchasePrice: string;
  sellingPrice: string;
  gstPercentage: string;
  initialStock: string;
  minimumStock: string;
  warrantyMonths: string;
  isActive: boolean;
}

const BLANK: FormShape = {
  name: "",
  sku: "",
  barcode: "",
  brand: "",
  categoryId: "",
  description: "",
  purchasePrice: "",
  sellingPrice: "",
  gstPercentage: "18",
  initialStock: "0",
  minimumStock: "5",
  warrantyMonths: "0",
  isActive: true,
};

export function ProductFormDialog({
  open,
  onOpenChange,
  product,
  categories,
  onSuccess,
}: ProductFormDialogProps) {
  const isEdit = !!product;
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormShape>({
    // Use `as any` to sidestep the Zod coerce/ZodResolver type friction.
    // Runtime validation is still handled by Zod on the server.
    resolver: zodResolver(
      (isEdit ? productUpdateSchema : productSchema) as any
    ) as any,
    defaultValues: BLANK,
  });

  const categoryId = watch("categoryId");

  // Sync form when dialog opens or product changes
  useEffect(() => {
    if (!open) return;

    if (product) {
      reset({
        name: product.name,
        sku: product.sku,
        barcode: product.barcode ?? "",
        brand: product.brand ?? "",
        categoryId: product.category_id ?? "",
        description: product.description ?? "",
        purchasePrice: String(product.purchase_price),
        sellingPrice: String(product.selling_price),
        gstPercentage: String(product.gst_percentage),
        initialStock: "0", // not editable on update
        minimumStock: String(product.minimum_stock),
        warrantyMonths: String(product.warranty_months),
        isActive: product.is_active,
      });
    } else {
      reset(BLANK);
    }
  }, [open, product, reset]);

  const onSubmit = async (values: FormShape) => {
    setSubmitting(true);

    try {
      // Build payload with numbers coerced and empty strings → undefined
      const payload = {
        name: values.name,
        sku: values.sku,
        barcode: values.barcode || "",
        brand: values.brand || "",
        categoryId: values.categoryId || null,
        description: values.description || "",
        purchasePrice: values.purchasePrice,
        sellingPrice: values.sellingPrice,
        gstPercentage: values.gstPercentage,
        minimumStock: values.minimumStock,
        warrantyMonths: values.warrantyMonths,
        isActive: values.isActive,
        // Only include initialStock for creates
        ...(isEdit ? {} : { initialStock: values.initialStock }),
      };

      const result = isEdit
        ? await updateProductAction({ id: product!.id, ...(payload as any) })
        : await createProductAction(payload as any);

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(
        isEdit
          ? `"${result.data.name}" updated`
          : `"${result.data.name}" created`
      );

      onOpenChange(false);
      onSuccess?.();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="clay-strong sm:max-w-2xl border-white/10 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center shrink-0">
              <Package className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-base">
                {isEdit ? "Edit product" : "New product"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {isEdit
                  ? "Update product details. Stock changes are done via inventory adjustments."
                  : "Add a new product to your catalog. Initial stock creates an inventory transaction."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* ── BASIC INFO ──────────────────────────── */}
          <div className="space-y-3">
            <div className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
              Basic info
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="p-name">Product name</Label>
                <Input
                  id="p-name"
                  placeholder="e.g. Samsung 43'' Smart TV"
                  autoFocus
                  className="clay-subtle h-10 border-0 focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:ring-offset-0"
                  {...register("name")}
                />
                {errors.name && (
                  <p className="text-xs text-destructive">{errors.name.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-sku">SKU</Label>
                <Input
                  id="p-sku"
                  placeholder="SAM-TV-43"
                  className="clay-subtle h-10 border-0 uppercase focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:ring-offset-0"
                  {...register("sku")}
                />
                {errors.sku && (
                  <p className="text-xs text-destructive">{errors.sku.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-barcode">
                  Barcode{" "}
                  <span className="text-xs text-muted-foreground font-normal">
                    (optional)
                  </span>
                </Label>
                <Input
                  id="p-barcode"
                  placeholder="8901234567890"
                  className="clay-subtle h-10 border-0 focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:ring-offset-0"
                  {...register("barcode")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-brand">
                  Brand{" "}
                  <span className="text-xs text-muted-foreground font-normal">
                    (optional)
                  </span>
                </Label>
                <Input
                  id="p-brand"
                  placeholder="Samsung"
                  className="clay-subtle h-10 border-0 focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:ring-offset-0"
                  {...register("brand")}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select
  value={categoryId || "none"}
  onValueChange={(v) =>
    setValue("categoryId", !v || v === "none" ? "" : v)
  }
>
                  <SelectTrigger className="clay-subtle h-10 border-0 text-sm">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent className="clay-strong border-white/10">
                    <SelectItem value="none">No category</SelectItem>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="p-desc">
                  Description{" "}
                  <span className="text-xs text-muted-foreground font-normal">
                    (optional)
                  </span>
                </Label>
                <Input
                  id="p-desc"
                  placeholder="Short description of the product"
                  className="clay-subtle h-10 border-0 focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:ring-offset-0"
                  {...register("description")}
                />
              </div>
            </div>
          </div>

          <Separator className="bg-white/5" />

          {/* ── PRICING & TAX ───────────────────────── */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground font-medium">
              <IndianRupee className="h-3 w-3" />
              Pricing & tax
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="p-cost">Purchase price</Label>
                <Input
                  id="p-cost"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  className="clay-subtle h-10 border-0 tabular-nums focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:ring-offset-0"
                  {...register("purchasePrice")}
                />
                {errors.purchasePrice && (
                  <p className="text-xs text-destructive">
                    {errors.purchasePrice.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-sell">Selling price</Label>
                <Input
                  id="p-sell"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  className="clay-subtle h-10 border-0 tabular-nums focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:ring-offset-0"
                  {...register("sellingPrice")}
                />
                {errors.sellingPrice && (
                  <p className="text-xs text-destructive">
                    {errors.sellingPrice.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-gst">GST %</Label>
                <Input
                  id="p-gst"
                  type="number"
                  step="0.01"
                  placeholder="18"
                  className="clay-subtle h-10 border-0 tabular-nums focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:ring-offset-0"
                  {...register("gstPercentage")}
                />
                {errors.gstPercentage && (
                  <p className="text-xs text-destructive">
                    {errors.gstPercentage.message}
                  </p>
                )}
              </div>
            </div>
          </div>

          <Separator className="bg-white/5" />

          {/* ── STOCK & WARRANTY ────────────────────── */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground font-medium">
              <Boxes className="h-3 w-3" />
              Stock & warranty
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {!isEdit && (
                <div className="space-y-1.5">
                  <Label htmlFor="p-init">Initial stock</Label>
                  <Input
                    id="p-init"
                    type="number"
                    step="1"
                    placeholder="0"
                    className="clay-subtle h-10 border-0 tabular-nums focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:ring-offset-0"
                    {...register("initialStock")}
                  />
                  {errors.initialStock && (
                    <p className="text-xs text-destructive">
                      {errors.initialStock.message}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="p-min">Minimum stock</Label>
                <Input
                  id="p-min"
                  type="number"
                  step="1"
                  placeholder="5"
                  className="clay-subtle h-10 border-0 tabular-nums focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:ring-offset-0"
                  {...register("minimumStock")}
                />
                {errors.minimumStock && (
                  <p className="text-xs text-destructive">
                    {errors.minimumStock.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-warranty">Warranty (months)</Label>
                <Input
                  id="p-warranty"
                  type="number"
                  step="1"
                  placeholder="0"
                  className="clay-subtle h-10 border-0 tabular-nums focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:ring-offset-0"
                  {...register("warrantyMonths")}
                />
                {errors.warrantyMonths && (
                  <p className="text-xs text-destructive">
                    {errors.warrantyMonths.message}
                  </p>
                )}
              </div>
            </div>

            {isEdit && (
              <p className="text-xs text-muted-foreground">
                Current stock: <span className="text-primary font-medium tabular-nums">{product?.current_stock ?? 0}</span> units.
                To adjust stock, use inventory adjustments (coming soon).
              </p>
            )}
          </div>

          <Separator className="bg-white/5" />

          {/* ── STATUS ──────────────────────────────── */}
          <div className="flex items-center gap-3">
            <input
              id="p-active"
              type="checkbox"
              className="h-4 w-4 rounded border-white/20 bg-white/5 accent-primary"
              {...register("isActive")}
            />
            <Label
              htmlFor="p-active"
              className="text-sm cursor-pointer select-none"
            >
              Active (available for POS and purchases)
            </Label>
          </div>

          <DialogFooter className="gap-2 sm:gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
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
                  Saving...
                </>
              ) : isEdit ? (
                "Save changes"
              ) : (
                "Create product"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}