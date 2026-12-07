"use server"

import { revalidatePath } from "next/cache"

import { requireRole, requireVerifiedSeller } from "@/lib/auth"
import { prepareImage, finishImageSave } from "@/lib/supabase/images"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function updateProfilePictureAction(
  formData: FormData
): Promise<{ error?: string; success?: string }> {
  const session = await requireRole(["consumer", "seller"])
  if (session.profile.role === "seller") await requireVerifiedSeller()
  const file = formData.get("imageFile")
  if (
    !(file instanceof File && file.size > 0) &&
    formData.get("removeImage") !== "true"
  ) {
    return { error: "Choose a picture or select Remove image before saving." }
  }
  const supabase = await createSupabaseServerClient()
  if (!supabase)
    return { error: "Supabase unavailable. Please try again later." }
  const seller = session.profile.role === "seller"
  if (seller && !session.sellerProfile)
    return { error: "Your shop profile could not be loaded." }
  const existingUrl = seller
    ? (session.sellerProfile?.logo_url ?? "")
    : session.profile.avatar_url
  const image = await prepareImage(
    supabase,
    session.userId,
    formData,
    existingUrl
  )
  if (image.error) return { error: image.error }

  const { error } = await supabase
    .from(seller ? "seller_profiles" : "profiles")
    .update(seller ? { logo_url: image.url } : { avatar_url: image.url })
    .eq(seller ? "user_id" : "id", session.userId)
    .select(seller ? "user_id" : "id")
    .single()
  await finishImageSave(
    supabase,
    session.userId,
    image,
    existingUrl,
    Boolean(error)
  )
  if (error)
    return { error: "Your picture could not be saved. Please try again." }

  revalidatePath(seller ? "/seller" : "/consumer", "layout")
  if (seller) revalidatePath("/consumer/shop", "layout")
  return { success: "Picture updated." }
}
