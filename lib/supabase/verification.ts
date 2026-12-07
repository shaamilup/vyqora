import { createSupabaseServerClient } from "@/lib/supabase/server"
import type {
  VerificationApplication,
  VerificationDocument,
} from "@/lib/seller-verification"

export async function loadSellerVerification(sellerId: string) {
  const supabase = await createSupabaseServerClient()
  if (!supabase) return { applications: [], documents: [], error: true }
  const { data, error } = await supabase
    .from("seller_verification_applications")
    .select("*")
    .eq("seller_id", sellerId)
    .order("revision", { ascending: false })
  const applications = (data ?? []) as VerificationApplication[]
  if (error) return { applications: [], documents: [], error: true }
  if (!applications.length) return { applications, documents: [], error: false }
  const result = await supabase
    .from("seller_verification_documents")
    .select("*")
    .in(
      "application_id",
      applications.map((app) => app.id)
    )
  return {
    applications,
    documents: (result.data ?? []) as VerificationDocument[],
    error: Boolean(result.error),
  }
}
