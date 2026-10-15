"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Users } from "lucide-react";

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
  customerSchema,
  type CustomerInput,
} from "@/lib/validations/customer";
import {
  createCustomerAction,
  updateCustomerAction,
  type CustomerRow,
} from "./actions";

interface CustomerFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer?: CustomerRow | null;
  onSuccess?: () => void;
}

export function CustomerFormDialog({
  open,
  onOpenChange,
  customer,
  onSuccess,
}: CustomerFormDialogProps) {
  const isEdit = !!customer;
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CustomerInput>({
    resolver: zodResolver(customerSchema),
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
    if (customer) {
      reset({
        name: customer.name,
        phone: customer.phone,
        email: customer.email ?? "",
        address: customer.address ?? "",
        gstin: customer.gstin ?? "",
        notes: customer.notes ?? "",
        isActive: customer.is_active,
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
  }, [open, customer, reset]);

  const onSubmit = async (values: CustomerInput) => {
    setSubmitting(true);

    try {
      const result = isEdit
        ? await updateCustomerAction({ id: customer!.id, ...values })
        : await createCustomerAction(values);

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
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-base">
                {isEdit ? "Edit customer" : "New customer"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {isEdit
                  ? "Update customer details."
                  : "Add a customer to track their purchases and outstanding balance."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Name */}
          <div className="space-y-1.5">
            <Label htmlFor="c-name">Name</Label>
            <Input
              id="c-name"
              placeholder="e.g. Rahul Sharma"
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
              <Label htmlFor="c-phone">Phone</Label>
              <Input
                id="c-phone"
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
              <Label htmlFor="c-email">
                Email{" "}
                <span className="text-xs text-muted-foreground font-normal">
                  (optional)
                </span>
              </Label>
              <Input
                id="c-email"
                type="email"
                placeholder="rahul@example.com"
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
            <Label htmlFor="c-gstin">
              GSTIN{" "}
              <span className="text-xs text-muted-foreground font-normal">
                (for B2B customers)
              </span>
            </Label>
            <Input
              id="c-gstin"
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
            <Label htmlFor="c-address">
              Address{" "}
              <span className="text-xs text-muted-foreground font-normal">
                (optional)
              </span>
            </Label>
            <Input
              id="c-address"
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
            <Label htmlFor="c-notes">
              Notes{" "}
              <span className="text-xs text-muted-foreground font-normal">
                (optional)
              </span>
            </Label>
            <Input
              id="c-notes"
              placeholder="e.g. VIP customer, prefers evening calls"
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
              id="c-active"
              type="checkbox"
              className="h-4 w-4 rounded border-white/20 bg-white/5 accent-primary"
              {...register("isActive")}
            />
            <Label
              htmlFor="c-active"
              className="text-sm cursor-pointer select-none"
            >
              Active (available in POS and sales)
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
                "Create customer"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}