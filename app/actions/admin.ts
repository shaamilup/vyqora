"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { requireRole } from "@/lib/auth"
import { indianPhoneSchema } from "@/lib/phone"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import { prepareImage, finishImageSave } from "@/lib/supabase/images"
import { removeAccountFiles } from "@/lib/supabase/account-files"
import type {
  AccountStatus,
  ProductStatus,
  ReportStatus,
  ShopStatus,
} from "@/lib/types/database"

export async function deleteAccountAction(
  targetUserId: string,
  confirmation: string
): Promise<{ success?: true; error?: string }> {
  const session = await requireRole(["admin"])
  if (!z.uuid().safeParse(targetUserId).success)
    return { error: "Invalid account ID." }
  if (confirmation !== "DELETE")
    return { error: "Type DELETE to confirm account deletion." }
  if (targetUserId === session.userId)
    return { error: "Administrator accounts cannot be deleted." }

  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }
  const { data: target, error: targetError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", targetUserId)
    .maybeSingle()
  if (targetError)
    return { error: "The account could not be loaded. Try again." }
  if (!target) return { error: "Account no longer exists. Refresh the page." }
  if (target.role !== "consumer" && target.role !== "seller")
    return { error: "Administrator accounts cannot be deleted." }

  try {
    await removeAccountFiles(supabase, targetUserId)
    const { error } = await supabase.rpc("admin_delete_account", {
      p_user_id: targetUserId,
      p_confirmation: confirmation,
    })
    if (error) throw error
  } catch (error) {
    console.error("Admin account deletion failed", error)
    return {
      error:
        "Deletion could not be completed. Some files may already have been removed. Refresh and try again.",
    }
  }
  revalidatePath("/", "layout")
  return { success: true }
}

async function logAdminAction(
  adminId: string,
  action: string,
  targetType: string,
  targetId: string,
  metadata: Record<string, string | number | boolean | null> = {}
) {
  const supabase = await createSupabaseServerClient()
  if (!supabase) return
  await supabase.from("admin_activity_logs").insert({
    admin_id: adminId,
    action,
    target_type: targetType,
    target_id: targetId,
    metadata,
  })
}

export async function setUserStatusAction(
  targetUserId: string,
  status: AccountStatus
) {
  const session = await requireRole(["admin"])
  if (targetUserId === session.userId) {
    return { error: "You cannot suspend your own administrator account." }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }

  const { error } = await supabase
    .from("profiles")
    .update({ status })
    .eq("id", targetUserId)

  if (error) return { error: error.message }

  await logAdminAction(
    session.userId,
    status === "suspended" ? "user_suspended" : "user_activated",
    "profile",
    targetUserId,
    { status }
  )

  revalidatePath("/admin")
  revalidatePath("/admin/users")
  return { success: true }
}

export async function setSellerShopStatusAction(
  sellerUserId: string,
  shopStatus: ShopStatus
) {
  const session = await requireRole(["admin"])
  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }

  const { error } = await supabase
    .from("seller_profiles")
    .update({ shop_status: shopStatus })
    .eq("user_id", sellerUserId)

  if (error) return { error: error.message }

  await logAdminAction(
    session.userId,
    "seller_status_updated",
    "seller_profile",
    sellerUserId,
    { shop_status: shopStatus }
  )

  revalidatePath("/admin")
  revalidatePath("/admin/sellers")
  return { success: true }
}

export async function moderateProductStatusAction(
  productId: string,
  status: ProductStatus
) {
  const session = await requireRole(["admin"])
  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }

  const { error } = await supabase
    .from("products")
    .update({ status })
    .eq("id", productId)

  if (error) return { error: error.message }

  await logAdminAction(
    session.userId,
    "product_moderated",
    "product",
    productId,
    { status }
  )

  revalidatePath("/admin")
  revalidatePath("/admin/products")
  revalidatePath("/consumer/shop")
  return { success: true }
}

const categorySchema = z.object({
  name: z.string().trim().min(2, "Category name is required."),
  slug: z
    .string()
    .trim()
    .min(2)
    .regex(
      /^[a-z0-9-]+$/,
      "Slug must use lowercase letters, numbers, and hyphens."
    ),
  description: z.string().trim().default(""),
  sortOrder: z.coerce.number().int().min(0).default(0),
})

export async function upsertCategoryAction(
  categoryId: string | null,
  formData: FormData
) {
  const session = await requireRole(["admin"])
  const rawName = String(formData.get("name") ?? "").trim()
  const rawSlug =
    String(formData.get("slug") ?? "").trim() ||
    rawName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")

  const parsed = categorySchema.safeParse({
    name: rawName,
    slug: rawSlug,
    description: formData.get("description") ?? "",
    sortOrder: formData.get("sortOrder") ?? 0,
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid category." }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }

  const payload = {
    name: parsed.data.name,
    slug: parsed.data.slug,
    description: parsed.data.description,
    sort_order: parsed.data.sortOrder,
  }

  if (categoryId) {
    const { error } = await supabase
      .from("categories")
      .update(payload)
      .eq("id", categoryId)
    if (error) return { error: error.message }
    await logAdminAction(
      session.userId,
      "category_updated",
      "category",
      categoryId,
      { name: payload.name }
    )
  } else {
    const { data, error } = await supabase
      .from("categories")
      .insert(payload)
      .select("id")
      .single<{ id: string }>()
    if (error) return { error: error.message }
    await logAdminAction(
      session.userId,
      "category_created",
      "category",
      data.id,
      { name: payload.name }
    )
  }

  revalidatePath("/admin/categories")
  revalidatePath("/consumer/shop")
  return { success: true }
}

export async function deleteCategoryAction(categoryId: string) {
  const session = await requireRole(["admin"])
  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }

  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("id", categoryId)

  if (error) return { error: error.message }

  await logAdminAction(
    session.userId,
    "category_deleted",
    "category",
    categoryId
  )

  revalidatePath("/admin/categories")
  revalidatePath("/consumer/shop")
  return { success: true }
}

export async function updateReportStatusAction(
  reportId: string,
  status: ReportStatus
) {
  const session = await requireRole(["admin"])
  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }

  const { error } = await supabase
    .from("reports")
    .update({ status })
    .eq("id", reportId)

  if (error) return { error: error.message }

  await logAdminAction(
    session.userId,
    "report_status_updated",
    "report",
    reportId,
    { status }
  )

  revalidatePath("/admin")
  revalidatePath("/admin/reports")
  return { success: true }
}

export async function updateAdminProfileAction(
  _prev: { error?: string; success?: string } | undefined,
  formData: FormData
) {
  const session = await requireRole(["admin"])
  const name = String(formData.get("name") ?? "").trim()
  const parsedPhone = indianPhoneSchema.safeParse(
    String(formData.get("phone") ?? "")
  )
  if (!parsedPhone.success)
    return { error: parsedPhone.error.issues[0].message }
  const phone = parsedPhone.data

  if (name.length < 2) {
    return { error: "Name must be at least 2 characters." }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }

  const image = await prepareImage(
    supabase,
    session.userId,
    formData,
    session.profile.avatar_url
  )
  if (image.error) return { error: image.error }

  const { error } = await supabase
    .from("profiles")
    .update({ name, phone, avatar_url: image.url })
    .eq("id", session.userId)

  await finishImageSave(
    supabase,
    session.userId,
    image,
    session.profile.avatar_url,
    Boolean(error)
  )

  if (error) return { error: error.message }

  revalidatePath("/admin", "layout")
  revalidatePath("/admin/profile")
  return { success: "Administrator profile updated!" }
}
