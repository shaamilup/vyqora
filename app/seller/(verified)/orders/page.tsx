import {
  SellerOrdersList,
  type SellerOrderRow,
} from "@/components/seller/seller-orders-list"
import { requireVerifiedSeller } from "@/lib/auth"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

export const dynamic = "force-dynamic"

export default async function SellerOrdersPage() {
  const session = await requireVerifiedSeller()
  const supabase = await createSupabaseServerClient()

  let items: SellerOrderRow[] = []
  let loadError = !supabase
  if (supabase) {
    const { data, error } = await supabase
      .from("order_items")
      .select(
        "id, order_id, product_name, unit_price, quantity, item_status, orders(id, shipping_address, notes, created_at)"
      )
      .eq("seller_id", session.userId)
      .order("id", { ascending: false })

    items = (data as unknown as SellerOrderRow[] | null) ?? []
    loadError = Boolean(error)
    if (error)
      console.error("Seller orders query failed", error.code, error.message)
  }

  if (loadError) {
    return (
      <div className="space-y-5">
        <h1 className="text-2xl font-bold tracking-tight">Manage Orders</h1>
        <Alert variant="destructive">
          <AlertTitle>Orders could not be loaded</AlertTitle>
          <AlertDescription>
            Please refresh and try again. If the problem persists, contact
            support.
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return <SellerOrdersList items={items} />
}
