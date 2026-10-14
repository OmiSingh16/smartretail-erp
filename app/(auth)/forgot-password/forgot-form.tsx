"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, ArrowLeft, MailCheck } from "lucide-react";

import { ClayCard } from "@/components/shared/clay-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { forgotPasswordAction } from "@/app/auth/actions";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/lib/validations/auth";

export function ForgotPasswordForm() {
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ForgotPasswordInput) => {
    setSubmitting(true);
    const result = await forgotPasswordAction(values);
    setSubmitting(false);
    if (result?.error) {
      toast.error(result.error);
    } else {
      setSent(true);
    }
  };

  if (sent) {
    return (
      <ClayCard className="w-full max-w-md p-8 text-center">
        <div className="h-14 w-14 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center mx-auto mb-4 glow-gold-sm">
          <MailCheck className="h-6 w-6 text-primary" />
        </div>
        <h2 className="text-lg font-semibold mb-2">Check your email</h2>
        <p className="text-sm text-muted-foreground mb-6">
          We sent a password reset link. Check your inbox and follow the link.
        </p>
        <Link
          href="/login"
          className="text-sm text-primary hover:underline inline-flex items-center gap-1"
        >
          <ArrowLeft className="h-3 w-3" /> Back to login
        </Link>
      </ClayCard>
    );
  }

  return (
    <ClayCard className="w-full max-w-md p-8">
      <div className="mb-8">
        <h2 className="text-lg font-semibold mb-1">Forgot password?</h2>
        <p className="text-sm text-muted-foreground">
          Enter your email and we&apos;ll send you a reset link.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@shop.com"
            className="clay-subtle h-11 border-0 focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:ring-offset-0"
            {...register("email")}
          />
          {errors.email && (
            <p className="text-xs text-destructive">{errors.email.message}</p>
          )}
        </div>

        <Button
          type="submit"
          disabled={submitting}
          className="w-full h-11 font-medium glow-gold-sm"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Sending...
            </>
          ) : (
            "Send reset link"
          )}
        </Button>
      </form>

      <div className="mt-6 text-center">
        <Link
          href="/login"
          className="text-sm text-primary hover:underline inline-flex items-center gap-1"
        >
          <ArrowLeft className="h-3 w-3" /> Back to login
        </Link>
      </div>
    </ClayCard>
  );
}