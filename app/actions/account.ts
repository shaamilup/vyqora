"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { requireRole } from "@/lib/auth"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import { removeUserImages } from "@/lib/supabase/images"
import type { ReportTargetType } from "@/lib/types/database"

export interface ActionFeedback {
  error?: string
  success?: string
}

export async function deleteConsumerAccountAction(
  _previous: ActionFeedback | undefined,
  formData: FormData
): Promise<ActionFeedback> {
  const session = await requireRole(["consumer"])
  if (formData.get("confirmation") !== "DELETE") {
    return { error: "Type DELETE to confirm account deletion." }
  }
  const supabase = await createSupabaseServerClient()
  if (!supabase)
    return { error: "Supabase unavailable. Please try again later." }

  const cleanupError = await removeUserImages(supabase, session.userId)
  if (cleanupError) return { error: cleanupError }

  const { error } = await supabase.rpc("delete_consumer_account")
  if (error) {
    console.error("Consumer account deletion failed", error.code, error.message)
    return {
      error:
        "Your account could not be deleted. Please try again or contact support.",
    }
  }
  await supabase.auth.signOut({ scope: "local" })
  revalidatePath("/", "layout")
  redirect("/login")
}

const passwordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })

const reportSchema = z.object({
  targetType: z.enum(["product", "seller", "support", "other"]),
  targetId: z.string().trim().optional(),
  subject: z.string().trim().min(3, "Please enter a brief subject."),
  details: z
    .string()
    .trim()
    .min(8, "Please provide a few details so we can help."),
})

export async function changePasswordAction(
  _prevState: ActionFeedback | undefined,
  formData: FormData
): Promise<ActionFeedback> {
  await requireRole(["consumer", "seller", "admin"])

  const parsed = passwordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid password." }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  })

  if (error) {
    return { error: error.message }
  }

  return { success: "Password updated successfully." }
}

export async function submitReportAction(
  _prevState: ActionFeedback | undefined,
  formData: FormData
): Promise<ActionFeedback> {
  const session = await requireRole(["consumer", "seller"])

  const parsed = reportSchema.safeParse({
    targetType: (formData.get("targetType") ?? "support") as ReportTargetType,
    targetId: formData.get("targetId") || "",
    subject: formData.get("subject"),
    details: formData.get("details"),
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid submission." }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }

  const { error } = await supabase.from("reports").insert({
    reporter_id: session.userId,
    target_type: parsed.data.targetType,
    target_id: parsed.data.targetId ?? "",
    subject: parsed.data.subject,
    details: parsed.data.details,
    status: "open",
  })

  if (error) {
    return { error: error.message }
  }

  revalidatePath("/admin/reports")
  return {
    success: "Submitted! Our platform team will review your message shortly.",
  }
}
