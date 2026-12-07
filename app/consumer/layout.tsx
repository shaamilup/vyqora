import { ConsumerShell } from "@/components/shells/consumer-shell"
import { requireRole } from "@/lib/auth"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export default async function ConsumerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireRole(["consumer"])
  const supabase = await createSupabaseServerClient()

  let cartCount = 0
  if (supabase) {
    const { data } = await supabase
      .from("cart_items")
      .select("quantity")
      .eq("consumer_id", session.userId)
    cartCount = (data ?? []).reduce((sum, item) => sum + item.quantity, 0)
  }

  return (
    <ConsumerShell
      cartCount={cartCount}
      userName={session.profile.name}
      email={session.profile.email}
      imageUrl={session.profile.avatar_url}
    >
      {children}
    </ConsumerShell>
  )
}
