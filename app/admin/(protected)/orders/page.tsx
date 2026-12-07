import { ClipboardList } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatCurrency, requireRole } from "@/lib/auth"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { Order } from "@/lib/types/database"

export const dynamic = "force-dynamic"

interface AdminOrderRow extends Order {
  profiles?: { name: string; email: string } | null
}

export default async function AdminOrdersPage() {
  await requireRole(["admin"])
  const supabase = await createSupabaseServerClient()

  let orders: AdminOrderRow[] = []
  if (supabase) {
    const { data } = await supabase
      .from("orders")
      .select("*, profiles(name, email), order_items(*)")
      .order("created_at", { ascending: false })
    orders = (data as unknown as AdminOrderRow[] | null) ?? []
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Order Overview</h1>
        <p className="text-sm text-muted-foreground">
          Platform-wide order monitoring for support and oversight.
        </p>
      </div>

      <Card>
        <CardContent className="p-0">
          {orders.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center">
              <ClipboardList className="size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                No orders placed on the platform yet.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Consumer</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-end">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>
                      <p className="font-mono text-xs font-semibold">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(order.created_at).toLocaleDateString()}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm font-medium">
                        {order.profiles?.name ?? "Consumer"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {order.profiles?.email ?? ""}
                      </p>
                    </TableCell>
                    <TableCell className="text-xs">
                      {(order.order_items ?? []).length} line item(s)
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{order.status}</Badge>
                    </TableCell>
                    <TableCell className="text-end font-semibold text-primary">
                      {formatCurrency(Number(order.total_amount))}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
