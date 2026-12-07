import { IMAGE_BUCKET, validateImage } from "@/lib/image-upload"
import type { createSupabaseServerClient } from "@/lib/supabase/server"
import { getSupabaseEnv } from "@/lib/supabase/env"

type SupabaseClient = NonNullable<
  Awaited<ReturnType<typeof createSupabaseServerClient>>
>

export async function removeUserImages(
  supabase: SupabaseClient,
  userId: string
) {
  // Use Storage's API to delete both the object metadata and backing files.
  // Supabase refuses to delete Auth users while they own Storage objects.
  for (;;) {
    const { data, error } = await supabase.storage
      .from(IMAGE_BUCKET)
      .list(userId, { limit: 100 })
    if (error) {
      console.error("Account image listing failed", error.message)
      return "Images could not be removed. Please try again or contact support."
    }
    if (!data?.length) return null
    const paths = data
      .filter((file) => file.id)
      .map((file) => `${userId}/${file.name}`)
    if (!paths.length)
      return "Unexpected image folders found. Please contact support."
    const { error: deleteError } = await supabase.storage
      .from(IMAGE_BUCKET)
      .remove(paths)
    if (deleteError) {
      console.error("Account image deletion failed", deleteError.message)
      return "Images could not be removed. Please try again or contact support."
    }
  }
}

export async function prepareImage(
  supabase: SupabaseClient,
  userId: string,
  formData: FormData,
  existingUrl: string | null
) {
  const file = formData.get("imageFile")
  if (!(file instanceof File) || file.size === 0) {
    return {
      url: formData.get("removeImage") === "true" ? "" : (existingUrl ?? ""),
      uploadedPath: undefined,
      error: undefined,
    }
  }
  const validationError = await validateImage(file)
  if (validationError)
    return { url: "", uploadedPath: undefined, error: validationError }
  const extension =
    file.type === "image/jpeg"
      ? "jpg"
      : file.type === "image/png"
        ? "png"
        : "webp"
  const path = `${userId}/${crypto.randomUUID()}.${extension}`
  const { error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false })
  if (error) {
    console.error("Image upload failed", error.message)
    return {
      url: "",
      uploadedPath: undefined,
      error: "Image upload failed. Please try again or contact support.",
    }
  }
  return {
    url: supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl,
    uploadedPath: path,
    error: undefined,
  }
}

export async function removeOwnedImage(
  supabase: SupabaseClient,
  userId: string,
  url: string | null
) {
  const prefix = `${getSupabaseEnv().url}/storage/v1/object/public/${IMAGE_BUCKET}/${userId}/`
  if (!url?.startsWith(prefix)) return
  const filename = url.slice(prefix.length)
  if (!/^[a-f0-9-]+\.(jpg|png|webp)$/.test(filename)) return
  const { error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .remove([`${userId}/${filename}`])
  if (error) console.error("Old image cleanup failed", error.message)
}

export async function finishImageSave(
  supabase: SupabaseClient,
  userId: string,
  image: Awaited<ReturnType<typeof prepareImage>>,
  existingUrl: string | null,
  failed: boolean
) {
  if (failed && image.uploadedPath) {
    const { error } = await supabase.storage
      .from(IMAGE_BUCKET)
      .remove([image.uploadedPath])
    if (error) console.error("Unused image cleanup failed", error.message)
  } else if (!failed && image.url !== existingUrl) {
    await removeOwnedImage(supabase, userId, existingUrl)
  }
}
