import { redirect } from "next/navigation"

import { SplashGate } from "@/components/splash-gate"
import { getHomePathForRole, getSessionContext } from "@/lib/auth"
import { isSupabaseConfigured } from "@/lib/supabase/env"

export const dynamic = "force-dynamic"

export default async function HomePage() {
  const configured = isSupabaseConfigured()

  if (configured) {
    const session = await getSessionContext()
    if (session) {
      if (session.profile.status === "suspended") {
        redirect("/suspended")
      }
      redirect(getHomePathForRole(session.profile.role))
    }
  }

  return <SplashGate supabaseConfigured={configured} />
}
