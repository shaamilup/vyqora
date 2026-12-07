import { AuthShell } from "@/components/auth/auth-shell"
import { ResetPasswordForm } from "@/components/auth/reset-password-form"
import { isSupabaseConfigured } from "@/lib/supabase/env"

export const dynamic = "force-dynamic"

export default function ResetPasswordPage() {
  return (
    <AuthShell supabaseConfigured={isSupabaseConfigured()}>
      <ResetPasswordForm />
    </AuthShell>
  )
}
