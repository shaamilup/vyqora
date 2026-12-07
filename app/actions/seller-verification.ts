"use server"

import { revalidatePath } from "next/cache"
import { requireRole } from "@/lib/auth"
import { indianPhoneSchema } from "@/lib/phone"
import {
  DOCUMENT_BUCKET,
  verificationDraftSchema,
  validateVerificationDocument,
  type DocumentKind,
  type VerificationDetails,
} from "@/lib/seller-verification"
import { createSupabaseServerClient } from "@/lib/supabase/server"

function refreshVerification() {
  revalidatePath("/seller", "layout")
  revalidatePath("/admin/sellers", "layout")
  revalidatePath("/consumer/shop", "layout")
}

export async function saveVerificationDraftAction(
  details: VerificationDetails
): Promise<{ id?: string; error?: string }> {
  await requireRole(["seller"])
  const parsed = verificationDraftSchema.safeParse(details)
  if (!parsed.success) return { error: parsed.error.issues[0].message }
  const phone = indianPhoneSchema.safeParse(parsed.data.phone)
  if (phone.success) parsed.data.phone = phone.data
  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }
  const { data, error } = await supabase.rpc("save_seller_verification", {
    p_details: parsed.data,
  })
  if (error) return { error: error.message }
  refreshVerification()
  return { id: data as string }
}

export async function uploadVerificationDocumentAction(
  formData: FormData
): Promise<{ error?: string; success?: boolean }> {
  const session = await requireRole(["seller"])
  const applicationId = String(formData.get("applicationId") ?? "")
  const kind = String(formData.get("kind") ?? "") as DocumentKind
  const file = formData.get("file")
  if (
    !/^[a-f0-9-]{36}$/i.test(applicationId) ||
    !["pan", "address", "gst"].includes(kind) ||
    !(file instanceof File)
  )
    return { error: "Choose a document for your draft application." }
  const validationError = await validateVerificationDocument(file)
  if (validationError) return { error: validationError }
  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }
  const { data: application } = await supabase
    .from("seller_verification_applications")
    .select("id")
    .eq("id", applicationId)
    .eq("seller_id", session.userId)
    .eq("status", "draft")
    .maybeSingle()
  if (!application)
    return { error: "Only your draft application can accept uploads." }
  const ext =
    file.type === "application/pdf"
      ? "pdf"
      : file.type === "image/png"
        ? "png"
        : "jpg"
  const storagePath = `${session.userId}/${applicationId}/${crypto.randomUUID()}.${ext}`
  const { error: uploadError } = await supabase.storage
    .from(DOCUMENT_BUCKET)
    .upload(storagePath, file, { contentType: file.type, upsert: false })
  if (uploadError) return { error: "Document upload failed. Please try again." }
  const { data: oldPath, error } = await supabase.rpc(
    "register_verification_document",
    {
      p_application: applicationId,
      p_kind: kind,
      p_path: storagePath,
      p_filename: file.name.slice(0, 200),
      p_mime: file.type,
      p_size: file.size,
    }
  )
  if (error) {
    await supabase.storage.from(DOCUMENT_BUCKET).remove([storagePath])
    return { error: error.message }
  }
  if (
    typeof oldPath === "string" &&
    oldPath.startsWith(`${session.userId}/${applicationId}/`)
  )
    await supabase.storage.from(DOCUMENT_BUCKET).remove([oldPath])
  refreshVerification()
  return { success: true }
}

export async function submitVerificationAction(
  applicationId: string
): Promise<{ error?: string; success?: boolean }> {
  await requireRole(["seller"])
  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }
  const { error } = await supabase.rpc("submit_seller_verification", {
    p_application: applicationId,
  })
  if (error) return { error: error.message }
  refreshVerification()
  return { success: true }
}

export async function reviewVerificationAction(
  applicationId: string,
  decision: "verified" | "rejected",
  reason: string
): Promise<{ error?: string; success?: boolean }> {
  await requireRole(["admin"])
  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }
  const { error } = await supabase.rpc("review_seller_verification", {
    p_application: applicationId,
    p_decision: decision,
    p_reason: reason,
  })
  if (error) return { error: error.message }
  refreshVerification()
  return { success: true }
}

export async function getVerificationDocumentUrlAction(
  documentId: string
): Promise<{ url?: string; error?: string }> {
  await requireRole(["seller", "admin"])
  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }
  const { data: document } = await supabase
    .from("seller_verification_documents")
    .select("storage_path,filename")
    .eq("id", documentId)
    .maybeSingle()
  if (!document) return { error: "Document unavailable." }
  const { data, error } = await supabase.storage
    .from(DOCUMENT_BUCKET)
    .createSignedUrl(document.storage_path, 300, {
      download: document.filename,
    })
  return error
    ? { error: "Document could not be opened." }
    : { url: data.signedUrl }
}
