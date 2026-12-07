"use client"

import * as React from "react"
import { formatCurrency } from "@/lib/format"
import Link from "next/link"
import { Loader2, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react"

import {
  placeOrderAction,
  removeFromCartAction,
  updateCartQuantityAction,
} from "@/app/actions/consumer"
import { ProductImage } from "@/components/product-image"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import type { CartItemWithProduct } from "@/lib/types/database"

export function CartClient({ items }: { items: CartItemWithProduct[] }) {
  const [pendingId, setPendingId] = React.useState<string | null>(null)
  const [checkoutState, checkoutAction, checkoutPending] = React.useActionState<
    { error?: string } | undefined,
    FormData
  >(placeOrderAction, undefined)

  const subtotal = items.reduce((sum, item) => {
    const price = Number(item.products?.price ?? 0)
    return sum + price * item.quantity
  }, 0)

  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
          <ShoppingCart className="size-10 text-muted-foreground" />
          <div className="space-y-1">
            <p className="font-semibold">Your cart is empty</p>
            <p className="text-xs text-muted-foreground">
              Browse the VYQORA Shop to add training equipment, apparel, or
              hydration gear.
            </p>
          </div>
          <Button asChild>
            <Link href="/consumer/shop">Explore Shop</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="flex flex-col gap-3 lg:col-span-2">
        {items.map((item) => {
          const product = item.products
          if (!product)
            return (
              <Card key={item.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-medium">Unavailable item</p>
                    <p className="text-sm text-muted-foreground">
                      Remove this item before checking out.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={pendingId === item.id}
                    onClick={async () => {
                      setPendingId(item.id)
                      try {
                        await removeFromCartAction(item.id)
                      } finally {
                        setPendingId(null)
                      }
                    }}
                  >
                    Remove item
                  </Button>
                </CardContent>
              </Card>
            )
          const isBusy = pendingId === item.id

          return (
            <Card key={item.id}>
              <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <div className="size-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                  <ProductImage
                    src={product.image_url}
                    alt={product.name}
                    className="size-full"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <Link
                    href={`/consumer/shop/${product.id}`}
                    className="line-clamp-1 font-semibold hover:text-primary"
                  >
                    {product.name}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {formatCurrency(Number(product.price))} each •{" "}
                    {product.stock} available
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                  <div className="flex items-center gap-1 rounded-lg border border-border p-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={isBusy}
                      aria-label="Decrease quantity"
                      onClick={async () => {
                        setPendingId(item.id)
                        await updateCartQuantityAction(
                          item.id,
                          item.quantity - 1
                        )
                        setPendingId(null)
                      }}
                    >
                      <Minus className="size-3" />
                    </Button>
                    <span className="min-w-7 text-center text-sm font-medium">
                      {item.quantity}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={isBusy || item.quantity >= product.stock}
                      aria-label="Increase quantity"
                      onClick={async () => {
                        setPendingId(item.id)
                        await updateCartQuantityAction(
                          item.id,
                          item.quantity + 1
                        )
                        setPendingId(null)
                      }}
                    >
                      <Plus className="size-3" />
                    </Button>
                  </div>

                  <p className="w-20 text-end text-sm font-bold text-primary">
                    {formatCurrency(Number(product.price) * item.quantity)}
                  </p>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={isBusy}
                    aria-label="Remove item"
                    onClick={async () => {
                      setPendingId(item.id)
                      await removeFromCartAction(item.id)
                      setPendingId(null)
                    }}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Card className="h-fit">
        <CardHeader>
          <CardTitle className="text-lg">Order Confirmation</CardTitle>
          <CardDescription>
            Confirm delivery details to place your order.
          </CardDescription>
        </CardHeader>
        <form action={checkoutAction}>
          <CardContent className="grid gap-4">
            {checkoutState?.error ? (
              <Alert variant="destructive">
                <AlertDescription>{checkoutState.error}</AlertDescription>
              </Alert>
            ) : null}

            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Items subtotal</span>
              <span className="font-semibold">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Delivery</span>
              <span className="text-primary">Included</span>
            </div>
            <Separator />
            <div className="flex items-center justify-between text-base font-bold">
              <span>Total</span>
              <span className="text-primary">{formatCurrency(subtotal)}</span>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="shippingAddress">Delivery address</Label>
              <Input
                id="shippingAddress"
                name="shippingAddress"
                placeholder="123 Fitness Ave, Apt 4B, Austin, TX"
                required
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="notes">Order notes (optional)</Label>
              <Textarea
                id="notes"
                name="notes"
                rows={2}
                placeholder="Leave at front desk..."
              />
            </div>
          </CardContent>
          <CardFooter className="pt-4">
            <Button type="submit" disabled={checkoutPending}>
              {checkoutPending ? (
                <>
                  <Loader2 className="me-2 size-4 animate-spin" />
                  Confirming order...
                </>
              ) : (
                "Place Order"
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
