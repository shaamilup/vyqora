import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, CheckCircle2, Store, Truck } from "lucide-react"

import { AddToCartButton } from "@/components/consumer/add-to-cart-button"
import { ReportListingDialog } from "@/components/consumer/report-listing-dialog"
import { ProductImage } from "@/components/product-image"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { formatCurrency, requireRole } from "@/lib/auth"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { Product } from "@/lib/types/database"

export const dynamic = "force-dynamic"

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole(["consumer"])
  const { id } = await params
  const supabase = await createSupabaseServerClient()
  if (!supabase) notFound()

  const { data: product } = await supabase
    .from("products")
    .select(
      "*, categories(id, name, slug), seller_profiles!products_seller_profile_fkey(shop_name, shop_status)"
    )
    .eq("id", id)
    .eq("status", "active")
    .maybeSingle<Product>()

  if (!product) {
    notFound()
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <Button asChild variant="ghost">
          <Link
            href={`/consumer/shop?shop=${product.seller_id}&category=${encodeURIComponent(product.categories?.slug ?? "__uncategorized")}`}
          >
            <ArrowLeft className="me-1.5 size-4 rtl:rotate-180" />
            Back to Shop
          </Link>
        </Button>
        <ReportListingDialog
          productId={product.id}
          productName={product.name}
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="aspect-square overflow-hidden rounded-2xl border border-border bg-muted">
          <ProductImage
            src={product.image_url}
            alt={product.name}
            className="size-full"
          />
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">
              {product.categories?.name ?? "Fitness"}
            </Badge>
            <Badge variant="outline">{product.brand}</Badge>
          </div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {product.name}
          </h1>

          <p className="text-2xl font-bold text-primary">
            {formatCurrency(Number(product.price))}
          </p>

          <p className="text-sm leading-relaxed text-muted-foreground">
            {product.description || "No additional product details provided."}
          </p>

          <Separator />

          <div className="grid gap-2.5 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <CheckCircle2 className="size-4 text-primary" />
              <span>
                Availability:{" "}
                <strong className="text-foreground">
                  {product.stock > 0
                    ? `${product.stock} units ready to ship`
                    : "Currently out of stock"}
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Store className="size-4 text-primary" />
              <span>
                Sold by:{" "}
                <strong className="text-foreground">
                  {product.seller_profiles?.shop_name ?? "VYQORA Seller"}
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Truck className="size-4 text-primary" />
              <span>
                Standard tracked fulfillment (New → Processing → Shipped →
                Completed)
              </span>
            </div>
          </div>

          <Card className="mt-2 bg-muted/30">
            <CardContent className="flex flex-col gap-3 p-4 sm:flex-row">
              <AddToCartButton
                productId={product.id}
                stock={product.stock}
                className="flex-1"
              />
              <Button asChild variant="outline">
                <Link href="/consumer/cart">Go to Cart</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
