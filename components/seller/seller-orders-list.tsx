"use client"

import * as React from "react"
import { formatCurrency } from "@/lib/format"
import { ClipboardList } from "lucide-react"
import { toast } from "sonner"

import { updateSellerOrderItemStatusAction } from "@/app/actions/seller"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { OrderStatus } from "@/lib/types/database"

export interface SellerOrderRow {
  id: string
  order_id: string
  product_name: string
  unit_price: number
  quantity: number
  item_status: OrderStatus
  orders: {
    id: string
    shipping_address: string
    notes: string
    created_at: string
  } | null
}

const STATUS_FLOW: OrderStatus[] = ["New", "Processing", "Shipped", "Completed"]

export function SellerOrdersList({ items }: { items: SellerOrderRow[] }) {
  const [filter, setFilter] = React.useState<"All" | OrderStatus>("All")
  const [busyId, setBusyId] = React.useState<string | null>(null)

  const filtered =
    filter === "All" ? items : items.filter((i) => i.item_status === filter)

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Manage Orders</h1>
        <p className="text-sm text-muted-foreground">
          Update customer fulfillment status: New → Processing → Shipped →
          Completed.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["All", ...STATUS_FLOW] as const).map((status) => (
          <Button
            key={status}
            type="button"
            variant={filter === status ? "default" : "outline"}
            onClick={() => setFilter(status)}
          >
            {status}
          </Button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <ClipboardList className="size-9 text-muted-foreground" />
            <p className="font-medium">No matching orders</p>
            <p className="text-xs text-muted-foreground">
              Customer orders for your products will appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((item) => (
            <Card key={item.id}>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-2">
                <div>
                  <CardTitle className="text-base">
                    {item.product_name} × {item.quantity}
                  </CardTitle>
                  <CardDescription>
                    Order #{item.order_id.slice(0, 8).toUpperCase()} •{" "}
                    {item.orders?.created_at
                      ? new Date(item.orders.created_at).toLocaleDateString()
                      : ""}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{item.item_status}</Badge>
                  <span className="font-bold text-primary">
                    {formatCurrency(Number(item.unit_price) * item.quantity)}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-xs text-muted-foreground">
                  <p>
                    <strong className="text-foreground">Ship to:</strong>{" "}
                    {item.orders?.shipping_address ?? "N/A"}
                  </p>
                  {item.orders?.notes ? (
                    <p>
                      <strong className="text-foreground">Notes:</strong>{" "}
                      {item.orders.notes}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {STATUS_FLOW.map((status) => (
                    <Button
                      key={status}
                      type="button"
                      variant={
                        item.item_status === status ? "default" : "outline"
                      }
                      disabled={
                        busyId === item.id || item.item_status === status
                      }
                      onClick={async () => {
                        setBusyId(item.id)
                        const res = await updateSellerOrderItemStatusAction(
                          item.id,
                          status
                        )
                        setBusyId(null)
                        if (res?.error) toast.error(res.error)
                        else toast.success(`Status updated to ${status}`)
                      }}
                    >
                      {status}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
