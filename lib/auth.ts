import { redirect } from "next/navigation"

import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { Profile, SellerProfile, UserRole } from "@/lib/types/database"
import {
  verificationPath,
  type VerificationStatus,
} from "@/lib/seller-verification"

export function getHomePathForRole(role: UserRole): string {
  switch (role) {
    case "seller":
      return "/seller"
    case "admin":
      return "/admin"
    case "consumer":
    default:
      return "/consumer"
  }
}

export interface SessionContext {
  userId: string
  profile: Profile
  sellerProfile: SellerProfile | null
  verificationStatus: VerificationStatus
}

export async function getSessionContext(): Promise<SessionContext | null> {
  const supabase = await createSupabaseServerClient()
  if (!supabase) return null

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return null
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single<Profile>()

  if (profileError || !profile) {
    return null
  }

  let sellerProfile: SellerProfile | null = null
  if (profile.role === "seller") {
    const { data } = await supabase
      .from("seller_profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle<SellerProfile>()
    sellerProfile = data
  }

  let verificationStatus: VerificationStatus = "not_started"
  if (profile.role === "seller") {
    const { data, error } = await supabase
      .from("seller_verifications")
      .select("status")
      .eq("seller_id", user.id)
      .maybeSingle()
    if (!error && data) verificationStatus = data.status as VerificationStatus
  }
  return {
    userId: user.id,
    profile,
    sellerProfile,
    verificationStatus,
  }
}

export async function requireRole(
  allowedRoles: UserRole[]
): Promise<SessionContext> {
  const session = await getSessionContext()

  if (!session) {
    if (allowedRoles.includes("admin") && allowedRoles.length === 1) {
      redirect("/admin/login")
    }
    redirect("/login")
  }

  if (session.profile.status === "suspended") {
    redirect("/suspended")
  }

  if (!allowedRoles.includes(session.profile.role)) {
    redirect(getHomePathForRole(session.profile.role))
  }

  return session
}

export { formatCurrency } from "@/lib/format"

export async function requireVerifiedSeller(): Promise<SessionContext> {
  const session = await requireRole(["seller"])
  if (session.verificationStatus !== "verified")
    redirect(verificationPath(session.verificationStatus))
  return session
}
