"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { requireVerifiedSeller } from "@/lib/auth"
import { createSupabaseServerClient } from "@/lib/supabase/server"

const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must have at least 2 characters."),
  slug: z
    .string()
    .min(2)
    .regex(
      /^[a-z0-9-]+$/,
      "Use lowercase letters, numbers, and hyphens for the slug."
    ),
  description: z.string().trim().max(2000),
  sortOrder: z.coerce.number().int().min(0),
})

function refreshCategories() {
  revalidatePath("/seller/categories")
  revalidatePath("/seller/products")
  revalidatePath("/seller")
  revalidatePath("/consumer/shop", "layout")
  revalidatePath("/admin/categories")
}

export async function upsertSellerCategoryAction(
  categoryId: string | null,
  formData: FormData
) {
  const session = await requireVerifiedSeller()
  const name = String(formData.get("name") ?? "").trim()
  const slug =
    String(formData.get("slug") ?? "").trim() ||
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
  const parsed = categorySchema.safeParse({
    name,
    slug,
    description: formData.get("description") ?? "",
    sortOrder: formData.get("sortOrder") ?? 0,
  })
  if (!parsed.success)
    return { error: parsed.error.issues[0]?.message ?? "Invalid category." }
  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }
  const payload = {
    name: parsed.data.name,
    slug: parsed.data.slug,
    description: parsed.data.description,
    sort_order: parsed.data.sortOrder,
    seller_id: session.userId,
  }
  const query = categoryId
    ? supabase
        .from("categories")
        .update(payload)
        .eq("id", categoryId)
        .eq("seller_id", session.userId)
    : supabase.from("categories").insert(payload)
  const { data, error } = await query.select("id").single()
  if (error || !data)
    return {
      error:
        error?.code === "23505"
          ? "A category with this slug already exists in your shop."
          : "Category could not be saved. Please try again.",
    }
  refreshCategories()
  return { success: true }
}

export async function deleteSellerCategoryAction(categoryId: string) {
  const session = await requireVerifiedSeller()
  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }
  const { data, error } = await supabase
    .from("categories")
    .delete()
    .eq("id", categoryId)
    .eq("seller_id", session.userId)
    .select("id")
    .single()
  if (error || !data)
    return { error: "Category could not be deleted. Please try again." }
  refreshCategories()
  return { success: true }
}
