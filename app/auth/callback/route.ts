import { NextResponse } from "next/server"

import { getHomePathForRole } from "@/lib/auth"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { UserRole } from "@/lib/types/database"

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get("code")
  const next = searchParams.get("next")

  const supabase = await createSupabaseServerClient()
  if (!supabase) {
    return NextResponse.redirect(`${origin}/login`)
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      if (next && next.startsWith("/")) {
        return NextResponse.redirect(`${origin}${next}`)
      }
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single<{ role: UserRole }>()
        if (profile?.role) {
          return NextResponse.redirect(
            `${origin}${getHomePathForRole(profile.role)}`
          )
        }
      }
    }
  }

  return NextResponse.redirect(`${origin}/login`)
}
