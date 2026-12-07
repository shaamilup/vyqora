import { redirect } from "next/navigation"

import { AuthShell } from "@/components/auth/auth-shell"
import { RegisterForm } from "@/components/auth/register-form"
import { getHomePathForRole, getSessionContext } from "@/lib/auth"
import { isSupabaseConfigured } from "@/lib/supabase/env"

export const dynamic = "force-dynamic"

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const configured = isSupabaseConfigured()
  if (configured) {
    const session = await getSessionContext()
    if (session) {
      redirect(getHomePathForRole(session.profile.role))
    }
  }

  const params = await searchParams
  const initialRole = params.role === "seller" ? "seller" : "consumer"

  return (
    <AuthShell supabaseConfigured={configured}>
      <RegisterForm initialRole={initialRole} />
    </AuthShell>
  )
}
