import { AuthShell } from "@/components/auth/auth-shell"
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form"
import { isSupabaseConfigured } from "@/lib/supabase/env"

export const dynamic = "force-dynamic"

export default function ForgotPasswordPage() {
  return (
    <AuthShell supabaseConfigured={isSupabaseConfigured()}>
      <ForgotPasswordForm />
    </AuthShell>
  )
}
