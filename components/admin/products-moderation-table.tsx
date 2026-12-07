"use client"

import * as React from "react"
import { formatCurrency } from "@/lib/format"
import { Search } from "lucide-react"
import { toast } from "sonner"

import { moderateProductStatusAction } from "@/app/actions/admin"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { Product, ProductStatus } from "@/lib/types/database"

export function ProductsModerationTable({ products }: { products: Product[] }) {
  const [search, setSearch] = React.useState("")
  const [busyId, setBusyId] = React.useState<string | null>(null)

  const filtered = products.filter(
    (p) =>
      !search.trim() ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.brand.toLowerCase().includes(search.toLowerCase())
  )

  async function moderate(id: string, status: ProductStatus) {
    setBusyId(id)
    const res = await moderateProductStatusAction(id, status)
    setBusyId(null)
    if (res?.error) toast.error(res.error)
    else toast.success(`Listing marked ${status}`)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search listings by name or brand..."
          className="ps-9"
        />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Seller</TableHead>
                <TableHead>Price / Stock</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-end">Moderation</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="py-8 text-center text-sm text-muted-foreground"
                  >
                    No listings found.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <p className="font-medium">{product.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {product.brand} •{" "}
                        {product.categories?.name ?? "Uncategorized"}
                      </p>
                    </TableCell>
                    <TableCell className="text-sm">
                      {product.seller_profiles?.shop_name ?? "Seller"}
                    </TableCell>
                    <TableCell className="text-xs">
                      {formatCurrency(Number(product.price))} • {product.stock}{" "}
                      left
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          product.status === "active"
                            ? "default"
                            : product.status === "removed"
                              ? "destructive"
                              : "secondary"
                        }
                        className="capitalize"
                      >
                        {product.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="space-x-1.5 text-end">
                      {(["active", "hidden", "removed"] as const).map((st) => (
                        <Button
                          key={st}
                          type="button"
                          variant={
                            product.status === st
                              ? "default"
                              : st === "removed"
                                ? "destructive"
                                : "outline"
                          }
                          disabled={
                            busyId === product.id || product.status === st
                          }
                          onClick={() => moderate(product.id, st)}
                        >
                          {st === "active"
                            ? "Approve"
                            : st === "hidden"
                              ? "Hide"
                              : "Remove"}
                        </Button>
                      ))}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
