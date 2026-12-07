import Link from "next/link"
import {
  AlertTriangle,
  Box,
  ClipboardList,
  DollarSign,
  Plus,
  Tags,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { formatCurrency, requireVerifiedSeller } from "@/lib/auth"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { OrderItem, Product } from "@/lib/types/database"

export const dynamic = "force-dynamic"

export default async function SellerHomePage() {
  const session = await requireVerifiedSeller()
  const supabase = await createSupabaseServerClient()

  let products: Product[] = []
  let orderItems: OrderItem[] = []

  if (supabase) {
    const [pRes, oRes] = await Promise.all([
      supabase
        .from("products")
        .select("*, categories(id, name, slug)")
        .eq("seller_id", session.userId)
        .order("created_at", { ascending: false }),
      supabase.from("order_items").select("*").eq("seller_id", session.userId),
    ])

    products = (pRes.data as Product[] | null) ?? []
    orderItems = (oRes.data as OrderItem[] | null) ?? []
  }

  const activeProducts = products.filter((p) => p.status === "active")
  const hiddenProductsCount = products.filter(
    (product) => product.status === "hidden"
  ).length
  const lowStock = products.filter(
    (p) => p.stock <= 5 && p.status !== "removed"
  )
  const pendingOrders = orderItems.filter(
    (item) => item.item_status === "New" || item.item_status === "Processing"
  )
  const totalSales = orderItems
    .filter((i) => i.item_status !== "Cancelled")
    .reduce((sum, item) => sum + Number(item.unit_price) * item.quantity, 0)

  const uniqueBrands = Array.from(
    new Set(products.map((p) => p.brand).filter(Boolean))
  )

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Seller Studio</h1>
          <p className="text-sm text-muted-foreground">
            {session.sellerProfile?.shop_name ?? "Your store"} • Quick snapshot
            of listings, stock, and order fulfillment.
          </p>
        </div>
        <Button asChild>
          <Link href="/seller/products?new=1">
            <Plus className="me-1.5 size-4" />
            Add New Product
          </Link>
        </Button>
      </div>

      {/* Business Overview */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Box className="size-4 text-primary" />
              Active Listings
            </CardDescription>
            <CardTitle className="text-2xl">{activeProducts.length}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {products.length} total products in catalog
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <ClipboardList className="size-4 text-primary" />
              Open Order Items
            </CardDescription>
            <CardTitle className="text-2xl">{pendingOrders.length}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {orderItems.length} total items ordered
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <AlertTriangle className="size-4 text-primary" />
              Stock Alerts
            </CardDescription>
            <CardTitle className="text-2xl">{lowStock.length}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Products with 5 or fewer units left
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <DollarSign className="size-4 text-primary" />
              Sales Summary
            </CardDescription>
            <CardTitle className="text-2xl">
              {formatCurrency(totalSales)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Shop status:{" "}
            <span className="font-medium text-foreground capitalize">
              {session.sellerProfile?.shop_status ?? "active"}
            </span>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Listing Overview</CardDescription>
            <CardTitle className="text-2xl">
              {activeProducts.length} active / {hiddenProductsCount} hidden
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Manage visibility anytime from Seller Studio → Products.
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Fulfillment Volume</CardDescription>
            <CardTitle className="text-2xl">
              {orderItems.length} order items
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Keep tracking statuses updated for consumers.
          </CardContent>
        </Card>
      </div>

      <div>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Tags className="size-4 text-primary" />
              Brands & Stock Alerts
            </CardTitle>
            <CardDescription>
              Brands in your store and items needing restock.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {uniqueBrands.length === 0 ? (
                <span className="text-xs text-muted-foreground">
                  No brands listed yet.
                </span>
              ) : (
                uniqueBrands.map((brand) => (
                  <Badge key={brand} variant="secondary">
                    {brand}
                  </Badge>
                ))
              )}
            </div>
            {lowStock.length > 0 ? (
              <div className="space-y-1.5 border-t border-border pt-3">
                {lowStock.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="truncate font-medium">{item.name}</span>
                    <Badge variant="destructive">{item.stock} left</Badge>
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
