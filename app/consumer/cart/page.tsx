import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { CartClient } from "@/components/consumer/cart-client"
import { Button } from "@/components/ui/button"
import { requireRole } from "@/lib/auth"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { CartItemWithProduct } from "@/lib/types/database"

export const dynamic = "force-dynamic"

export default async function ConsumerCartPage() {
  const session = await requireRole(["consumer"])
  const supabase = await createSupabaseServerClient()

  let items: CartItemWithProduct[] = []
  if (supabase) {
    const { data } = await supabase
      .from("cart_items")
      .select("*, products(*)")
      .eq("consumer_id", session.userId)
      .order("created_at", { ascending: false })
    items = (data as CartItemWithProduct[] | null) ?? []
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Your Cart</h1>
          <p className="text-sm text-muted-foreground">
            Review items and confirm your VYQORA order.
          </p>
        </div>
        <Button asChild variant="ghost">
          <Link href="/consumer/shop">
            <ArrowLeft className="me-1.5 size-4 rtl:rotate-180" />
            Continue Shopping
          </Link>
        </Button>
      </div>

      <CartClient items={items} />
    </div>
  )
}
