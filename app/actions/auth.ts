"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { z } from "zod"

import { getHomePathForRole } from "@/lib/auth"
import { indianPhoneSchema } from "@/lib/phone"
import { isSupabaseConfigured } from "@/lib/supabase/env"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { Profile } from "@/lib/types/database"

export interface AuthActionState {
  error?: string
  success?: string
}

const signInSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
  expectedRole: z.enum(["consumer", "seller"]).optional(),
})

const signUpSchema = z
  .object({
    name: z.string().trim().min(2, "Full name must be at least 2 characters."),
    email: z.string().trim().email("Enter a valid email address."),
    phone: indianPhoneSchema,
    role: z.enum(["consumer", "seller"]),
    shopName: z.string().trim().optional(),
    password: z.string().min(8, "Password must be at least 8 characters long."),
    confirmPassword: z.string(),
    acceptedTerms: z.literal("on", {
      error: "Please acknowledge the Terms and Privacy Policy.",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })
  .refine(
    (data) =>
      data.role !== "seller" || (data.shopName && data.shopName.length >= 2),
    {
      message: "Shop name is required for seller accounts.",
      path: ["shopName"],
    }
  )

const forgotSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
})

const resetSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })

export async function signInAction(
  _prevState: AuthActionState | undefined,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase environment variables are not configured." }
  }

  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    expectedRole: formData.get("expectedRole") || undefined,
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid credentials." }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) {
    return { error: "Unable to initialize Supabase client." }
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  })

  if (error || !data.user) {
    return { error: error?.message ?? "Invalid email or password." }
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", data.user.id)
    .single<Profile>()

  if (!profile) {
    await supabase.auth.signOut()
    return {
      error:
        "Account profile not found. Ensure the Supabase migration SQL has been applied.",
    }
  }

  if (profile.status === "suspended") {
    redirect("/suspended")
  }

  if (profile.role === "admin") {
    await supabase.auth.signOut()
    return {
      error: "Administrators must sign in through the dedicated Admin Portal.",
    }
  }

  redirect(getHomePathForRole(profile.role))
}

export async function signUpAction(
  _prevState: AuthActionState | undefined,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase environment variables are not configured." }
  }

  const parsed = signUpSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: String(formData.get("phone") ?? ""),
    role: formData.get("role"),
    shopName: formData.get("shopName"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
    acceptedTerms: formData.get("acceptedTerms"),
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid registration." }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) {
    return { error: "Unable to initialize Supabase client." }
  }

  const headersList = await headers()
  const origin = headersList.get("origin") ?? "http://localhost:3000"

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
      data: {
        name: parsed.data.name,
        phone: parsed.data.phone ?? "",
        role: parsed.data.role,
        shop_name: parsed.data.shopName ?? "",
      },
    },
  })

  if (error) {
    return { error: error.message }
  }

  if (data.session) {
    redirect(getHomePathForRole(parsed.data.role))
  }

  return {
    success:
      "Account created! Check your email inbox to confirm your address before signing in.",
  }
}

export async function adminSignInAction(
  _prevState: AuthActionState | undefined,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase environment variables are not configured." }
  }

  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid credentials." }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) {
    return { error: "Unable to initialize Supabase client." }
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  })

  if (error || !data.user) {
    return { error: error?.message ?? "Invalid administrator credentials." }
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("id", data.user.id)
    .single<{ role: string; status: string }>()

  if (!profile || profile.role !== "admin") {
    await supabase.auth.signOut()
    return {
      error: "Access denied. This portal is restricted to platform admins.",
    }
  }

  if (profile.status === "suspended") {
    await supabase.auth.signOut()
    return { error: "This administrator account is currently suspended." }
  }

  redirect("/admin")
}

export async function forgotPasswordAction(
  _prevState: AuthActionState | undefined,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase environment variables are not configured." }
  }

  const parsed = forgotSchema.safeParse({
    email: formData.get("email"),
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter a valid email." }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) {
    return { error: "Unable to initialize Supabase client." }
  }

  const headersList = await headers()
  const origin = headersList.get("origin") ?? "http://localhost:3000"

  const { error } = await supabase.auth.resetPasswordForEmail(
    parsed.data.email,
    {
      redirectTo: `${origin}/auth/callback?next=/reset-password`,
    }
  )

  if (error) {
    return { error: error.message }
  }

  return {
    success:
      "If an account exists for that email, a password reset link has been sent.",
  }
}

export async function resetPasswordAction(
  _prevState: AuthActionState | undefined,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = resetSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid password." }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) {
    return { error: "Supabase is not configured." }
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  })

  if (error) {
    return { error: error.message }
  }

  return {
    success: "Password updated successfully. You may now continue.",
  }
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient()
  if (supabase) {
    await supabase.auth.signOut()
  }
  redirect("/")
}
