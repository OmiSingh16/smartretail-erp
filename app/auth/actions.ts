"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import {
  loginSchema,
  signupSchema,
  forgotPasswordSchema,
  type LoginInput,
  type SignupInput,
  type ForgotPasswordInput,
} from "@/lib/validations/auth";

type ActionResponse = { error: string | null; success?: boolean };

// ────────────────────────────────────────────────────────────
// LOGIN
// ────────────────────────────────────────────────────────────
export async function loginAction(input: LoginInput): Promise<ActionResponse> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    // Don't leak whether email exists
    return { error: "Invalid email or password" };
  }

  redirect("/dashboard");
}

// ────────────────────────────────────────────────────────────
// SIGNUP
// ────────────────────────────────────────────────────────────
export async function signupAction(input: SignupInput): Promise<ActionResponse> {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.fullName,
        shop_name: parsed.data.shopName || undefined,
      },
    },
  });

  if (error) {
    if (error.message.includes("invite-only")) {
      return { error: "Signups are invite-only. Contact your shop owner." };
    }
    if (error.message.includes("already registered")) {
      return { error: "An account with this email already exists" };
    }
    return { error: error.message };
  }

  redirect("/dashboard");
}

// ────────────────────────────────────────────────────────────
// FORGOT PASSWORD
// ────────────────────────────────────────────────────────────
export async function forgotPasswordAction(
  input: ForgotPasswordInput
): Promise<ActionResponse> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/auth/callback?type=recovery`,
  });

  if (error) {
    return { error: "Could not send reset email. Try again later." };
  }

  return { error: null, success: true };
}

// ────────────────────────────────────────────────────────────
// LOGOUT
// ────────────────────────────────────────────────────────────
export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}