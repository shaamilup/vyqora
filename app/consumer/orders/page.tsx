import Link from "next/link"
import { CheckCircle2, Package } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { formatCurrency, requireRole } from "@/lib/auth"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { Order } from "@/lib/types/database"

export const dynamic = "force-dynamic"

const STATUS_BADGE_VARIANT: Record<
  string,
  "default" | "secondary" | "outline" | "destructive"
> = {
  New: "outline",
  Processing: "secondary",
  Shipped: "default",
  Completed: "default",
  Cancelled: "destructive",
}

export default async function ConsumerOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ placed?: string }>
}) {
  const session = await requireRole(["consumer"])
  const params = await searchParams
  const supabase = await createSupabaseServerClient()

  let orders: Order[] = []
  let loadError = !supabase
  if (supabase) {
    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("consumer_id", session.userId)
      .order("created_at", { ascending: false })
    orders = (data as Order[] | null) ?? []
    loadError = Boolean(error)
    if (error)
      console.error("Consumer orders query failed", error.code, error.message)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Order History</h1>
          <p className="text-sm text-muted-foreground">
            Track fulfillment progress from New → Processing → Shipped →
            Completed.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/consumer/shop">Shop More</Link>
        </Button>
      </div>

      {params.placed === "1" ? (
        <Alert className="border-primary/40 bg-primary/10">
          <CheckCircle2 className="size-4 text-primary" />
          <AlertTitle>Order confirmed!</AlertTitle>
          <AlertDescription>
            Your order has been placed and sent to the seller for fulfillment.
          </AlertDescription>
        </Alert>
      ) : null}

      {loadError ? (
        <Alert variant="destructive">
          <AlertTitle>Order history could not be loaded</AlertTitle>
          <AlertDescription>
            Please refresh and try again. If the problem persists, contact
            support.
          </AlertDescription>
        </Alert>
      ) : orders.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <Package className="size-10 text-muted-foreground" />
            <p className="font-semibold">No orders placed yet</p>
            <p className="text-xs text-muted-foreground">
              Once you check out from your cart, your order tracking timeline
              will appear here.
            </p>
            <Button asChild>
              <Link href="/consumer/shop">Browse Products</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {orders.map((order) => (
            <Card key={order.id}>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
                <div>
                  <CardTitle className="text-base">
                    Order #{order.id.slice(0, 8).toUpperCase()}
                  </CardTitle>
                  <CardDescription>
                    Placed on {new Date(order.created_at).toLocaleDateString()}{" "}
                    • Ship to: {order.shipping_address}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={STATUS_BADGE_VARIANT[order.status] ?? "outline"}
                  >
                    {order.status}
                  </Badge>
                  <span className="font-bold text-primary">
                    {formatCurrency(Number(order.total_amount))}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="grid gap-2 border-t border-border pt-3 text-sm">
                {(order.order_items ?? []).map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2"
                  >
                    <span>
                      {item.product_name}{" "}
                      <span className="text-muted-foreground">
                        x {item.quantity}
                      </span>
                    </span>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[11px]">
                        {item.item_status}
                      </Badge>
                      <span className="font-medium">
                        {formatCurrency(
                          Number(item.unit_price) * item.quantity
                        )}
                      </span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
