"use client"

import * as React from "react"
import { Loader2, ShoppingCart } from "lucide-react"
import { toast } from "sonner"

import { addToCartAction } from "@/app/actions/consumer"
import { Button } from "@/components/ui/button"

interface AddToCartButtonProps {
  productId: string
  stock: number
  quantity?: number
  className?: string
}

export function AddToCartButton({
  productId,
  stock,
  quantity = 1,
  className,
}: AddToCartButtonProps) {
  const [pending, startTransition] = React.useTransition()

  function handleAdd() {
    startTransition(async () => {
      const res = await addToCartAction(productId, quantity)
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success("Added to your cart")
      }
    })
  }

  return (
    <Button
      type="button"
      onClick={handleAdd}
      disabled={pending || stock <= 0}
      className={className}
    >
      {pending ? (
        <>
          <Loader2 className="me-1.5 size-4 animate-spin" />
          Adding...
        </>
      ) : (
        <>
          <ShoppingCart className="me-1.5 size-4" />
          {stock <= 0 ? "Out of stock" : "Add to Cart"}
        </>
      )}
    </Button>
  )
}
