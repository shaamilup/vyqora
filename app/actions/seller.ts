"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { requireVerifiedSeller } from "@/lib/auth"
import { indianPhoneSchema } from "@/lib/phone"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import {
  prepareImage,
  finishImageSave,
  removeOwnedImage,
} from "@/lib/supabase/images"
import type {
  OrderStatus,
  ProductStatus,
  ShopStatus,
} from "@/lib/types/database"

const productSchema = z.object({
  name: z.string().trim().min(2, "Product name is required."),
  description: z.string().trim().default(""),
  brand: z.string().trim().min(1, "Brand is required."),
  categoryId: z.union([
    z.literal(""),
    z.string().uuid("Select a valid category."),
  ]),
  price: z.coerce.number().min(0, "Price must be 0 or greater."),
  stock: z.coerce.number().int().min(0, "Stock cannot be negative."),
  isFeatured: z.boolean().optional(),
})

export async function upsertSellerProductAction(
  productId: string | null,
  formData: FormData
) {
  const session = await requireVerifiedSeller()
  const parsed = productSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    brand: formData.get("brand"),
    categoryId: formData.get("categoryId"),
    price: formData.get("price"),
    stock: formData.get("stock"),
    isFeatured: formData.get("isFeatured") === "on",
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid product." }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }

  let existingUrl = ""
  if (productId) {
    const { data, error } = await supabase
      .from("products")
      .select("image_url")
      .eq("id", productId)
      .eq("seller_id", session.userId)
      .single()
    if (error || !data) return { error: "Product not found." }
    existingUrl = data.image_url
  }
  if (parsed.data.categoryId) {
    const { data, error } = await supabase
      .from("categories")
      .select("id")
      .eq("id", parsed.data.categoryId)
      .eq("seller_id", session.userId)
      .single()
    if (error || !data)
      return { error: "Select a category belonging to your shop." }
  }
  const image = await prepareImage(
    supabase,
    session.userId,
    formData,
    existingUrl
  )
  if (image.error) return { error: image.error }

  const payload = {
    seller_id: session.userId,
    category_id: parsed.data.categoryId || null,
    brand: parsed.data.brand,
    name: parsed.data.name,
    description: parsed.data.description,
    price: parsed.data.price,
    stock: parsed.data.stock,
    image_url: image.url,
    is_featured: Boolean(parsed.data.isFeatured),
  }

  if (productId) {
    const { error } = await supabase
      .from("products")
      .update(payload)
      .eq("id", productId)
      .eq("seller_id", session.userId)
    await finishImageSave(
      supabase,
      session.userId,
      image,
      existingUrl,
      Boolean(error)
    )
    if (error) return { error: error.message }
  } else {
    const { error } = await supabase.from("products").insert({
      ...payload,
      status: "active",
    })
    await finishImageSave(
      supabase,
      session.userId,
      image,
      existingUrl,
      Boolean(error)
    )
    if (error) return { error: error.message }
  }

  revalidatePath("/seller")
  revalidatePath("/seller/products")
  revalidatePath("/consumer/shop")
  return { success: true }
}

export async function toggleSellerProductVisibilityAction(
  productId: string,
  nextStatus: ProductStatus
) {
  const session = await requireVerifiedSeller()
  if (nextStatus !== "active" && nextStatus !== "hidden") {
    return { error: "Invalid visibility status." }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }

  const { error } = await supabase
    .from("products")
    .update({ status: nextStatus })
    .eq("id", productId)
    .eq("seller_id", session.userId)

  if (error) return { error: error.message }
  revalidatePath("/seller")
  revalidatePath("/seller/products")
  revalidatePath("/consumer/shop")
  return { success: true }
}

export async function deleteSellerProductAction(productId: string) {
  const session = await requireVerifiedSeller()
  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }

  const { data, error } = await supabase
    .from("products")
    .delete()
    .eq("id", productId)
    .eq("seller_id", session.userId)
    .select("image_url")

  if (error) return { error: error.message }
  for (const product of data ?? [])
    await removeOwnedImage(supabase, session.userId, product.image_url)
  revalidatePath("/seller")
  revalidatePath("/seller/products")
  revalidatePath("/consumer/shop")
  return { success: true }
}

export async function updateSellerOrderItemStatusAction(
  orderItemId: string,
  nextStatus: OrderStatus
) {
  const session = await requireVerifiedSeller()
  const allowed: OrderStatus[] = ["New", "Processing", "Shipped", "Completed"]
  if (!allowed.includes(nextStatus)) {
    return { error: "Invalid order status." }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }

  const { error } = await supabase
    .from("order_items")
    .update({ item_status: nextStatus })
    .eq("id", orderItemId)
    .eq("seller_id", session.userId)

  if (error) return { error: error.message }
  revalidatePath("/seller")
  revalidatePath("/seller/orders")
  revalidatePath("/consumer/orders")
  return { success: true }
}

export async function updateSellerProfileAction(
  _prev: { error?: string; success?: string } | undefined,
  formData: FormData
) {
  const session = await requireVerifiedSeller()
  const name = String(formData.get("name") ?? "").trim()
  const shopName = String(formData.get("shopName") ?? "").trim()
  const description = String(formData.get("description") ?? "").trim()
  const contactEmail = String(formData.get("contactEmail") ?? "").trim()
  const phone = indianPhoneSchema.safeParse(
    String(formData.get("contactPhone") ?? "")
  )
  if (!phone.success) return { error: phone.error.issues[0].message }
  const contactPhone = phone.data
  const shopStatus = String(
    formData.get("shopStatus") ?? "active"
  ) as ShopStatus

  if (name.length < 2 || shopName.length < 2) {
    return { error: "Owner name and shop name are required." }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }

  const [pRes, sRes] = await Promise.all([
    supabase
      .from("profiles")
      .update({ name, phone: contactPhone })
      .eq("id", session.userId),
    supabase.from("seller_profiles").upsert({
      user_id: session.userId,
      shop_name: shopName,
      description,
      contact_email: contactEmail,
      contact_phone: contactPhone,
      shop_status:
        shopStatus === "paused" || shopStatus === "active"
          ? shopStatus
          : "active",
    }),
  ])
  if (pRes.error || sRes.error) {
    return { error: pRes.error?.message ?? sRes.error?.message ?? "Save error" }
  }

  revalidatePath("/seller", "layout")
  revalidatePath("/seller/profile")
  revalidatePath("/consumer/shop")
  return { success: "Seller profile updated!" }
}
