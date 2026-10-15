"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Truck } from "lucide-react";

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
import {
  supplierSchema,
  type SupplierInput,
} from "@/lib/validations/supplier";
import {
  createSupplierAction,
  updateSupplierAction,
  type SupplierRow,
} from "./actions";

interface SupplierFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplier?: SupplierRow | null;
  onSuccess?: () => void;
}

export function SupplierFormDialog({
  open,
  onOpenChange,
  supplier,
  onSuccess,
}: SupplierFormDialogProps) {
  const isEdit = !!supplier;
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SupplierInput>({
    resolver: zodResolver(supplierSchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      address: "",
      gstin: "",
      notes: "",
      isActive: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    if (supplier) {
      reset({
        name: supplier.name,
        phone: supplier.phone,
        email: supplier.email ?? "",
        address: supplier.address ?? "",
        gstin: supplier.gstin ?? "",
        notes: supplier.notes ?? "",
        isActive: supplier.is_active,
      });
    } else {
      reset({
        name: "",
        phone: "",
        email: "",
        address: "",
        gstin: "",
        notes: "",
        isActive: true,
      });
    }
  }, [open, supplier, reset]);

  const onSubmit = async (values: SupplierInput) => {
    setSubmitting(true);

    try {
      const result = isEdit
        ? await updateSupplierAction({ id: supplier!.id, ...values })
        : await createSupplierAction(values);

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(
        isEdit
          ? `"${result.data.name}" updated`
          : `"${result.data.name}" added`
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
      <DialogContent className="clay-strong sm:max-w-lg border-white/10 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center shrink-0">
              <Truck className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-base">
                {isEdit ? "Edit supplier" : "New supplier"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {isEdit
                  ? "Update supplier details."
                  : "Add a supplier to record purchases and track payables."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Name */}
          <div className="space-y-1.5">
            <Label htmlFor="s-name">Supplier name</Label>
            <Input
              id="s-name"
              placeholder="e.g. Sharma Distributors"
              autoFocus
              className="clay-subtle h-10 border-0 focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:ring-offset-0"
              {...register("name")}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          {/* Phone + Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="s-phone">Phone</Label>
              <Input
                id="s-phone"
                placeholder="+91 98765 43210"
                className="clay-subtle h-10 border-0 focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:ring-offset-0"
                {...register("phone")}
              />
              {errors.phone && (
                <p className="text-xs text-destructive">
                  {errors.phone.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="s-email">
                Email{" "}
                <span className="text-xs text-muted-foreground font-normal">
                  (optional)
                </span>
              </Label>
              <Input
                id="s-email"
                type="email"
                placeholder="sales@distributor.com"
                className="clay-subtle h-10 border-0 focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:ring-offset-0"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-xs text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>
          </div>

          {/* GSTIN */}
          <div className="space-y-1.5">
            <Label htmlFor="s-gstin">
              GSTIN{" "}
              <span className="text-xs text-muted-foreground font-normal">
                (for B2B purchases)
              </span>
            </Label>
            <Input
              id="s-gstin"
              placeholder="27AABCU9603R1ZM"
              className="clay-subtle h-10 border-0 uppercase font-mono text-sm focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:ring-offset-0"
              {...register("gstin")}
            />
            {errors.gstin && (
              <p className="text-xs text-destructive">
                {errors.gstin.message}
              </p>
            )}
          </div>

          {/* Address */}
          <div className="space-y-1.5">
            <Label htmlFor="s-address">
              Address{" "}
              <span className="text-xs text-muted-foreground font-normal">
                (optional)
              </span>
            </Label>
            <Input
              id="s-address"
              placeholder="Street, city, state, PIN"
              className="clay-subtle h-10 border-0 focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:ring-offset-0"
              {...register("address")}
            />
            {errors.address && (
              <p className="text-xs text-destructive">
                {errors.address.message}
              </p>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="s-notes">
              Notes{" "}
              <span className="text-xs text-muted-foreground font-normal">
                (optional)
              </span>
            </Label>
            <Input
              id="s-notes"
              placeholder="e.g. 30-day credit terms, delivers on Mondays"
              className="clay-subtle h-10 border-0 focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:ring-offset-0"
              {...register("notes")}
            />
            {errors.notes && (
              <p className="text-xs text-destructive">
                {errors.notes.message}
              </p>
            )}
          </div>

          {/* Active */}
          <div className="flex items-center gap-3 pt-1">
            <input
              id="s-active"
              type="checkbox"
              className="h-4 w-4 rounded border-white/20 bg-white/5 accent-primary"
              {...register("isActive")}
            />
            <Label
              htmlFor="s-active"
              className="text-sm cursor-pointer select-none"
            >
              Active (available in purchase forms)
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
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Saving...
                </>
              ) : isEdit ? (
                "Save changes"
              ) : (
                "Create supplier"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}