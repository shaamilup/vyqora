import { redirect } from "next/navigation"

import { AdminLoginForm } from "@/components/auth/admin-login-form"
import { AuthShell } from "@/components/auth/auth-shell"
import { getHomePathForRole, getSessionContext } from "@/lib/auth"
import { isSupabaseConfigured } from "@/lib/supabase/env"

export const dynamic = "force-dynamic"

export default async function AdminLoginPage() {
  const configured = isSupabaseConfigured()
  if (configured) {
    const session = await getSessionContext()
    if (session) {
      redirect(getHomePathForRole(session.profile.role))
    }
  }

  return (
    <AuthShell supabaseConfigured={configured}>
      <AdminLoginForm />
    </AuthShell>
  )
}
