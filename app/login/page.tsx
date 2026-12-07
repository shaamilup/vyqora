import { redirect } from "next/navigation"

import { AuthShell } from "@/components/auth/auth-shell"
import { LoginForm } from "@/components/auth/login-form"
import { getHomePathForRole, getSessionContext } from "@/lib/auth"
import { isSupabaseConfigured } from "@/lib/supabase/env"

export const dynamic = "force-dynamic"

export default async function LoginPage({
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
      <LoginForm initialRole={initialRole} />
    </AuthShell>
  )
}
