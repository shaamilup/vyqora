"use client"

import * as React from "react"
import { formatCurrency } from "@/lib/format"
import Link from "next/link"
import {
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Search,
  Tags,
  Trash2,
} from "lucide-react"
import { FormSelect } from "@/components/form-select"
import { toast } from "sonner"

import {
  deleteSellerProductAction,
  toggleSellerProductVisibilityAction,
  upsertSellerProductAction,
} from "@/app/actions/seller"
import { ProductImage } from "@/components/product-image"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ImagePicker } from "@/components/image-picker"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { Category, Product } from "@/lib/types/database"

interface ProductsManagerProps {
  products: Product[]
  categories: Category[]
  openNewOnMount?: boolean
}

export function ProductsManager({
  products,
  categories,
  openNewOnMount = false,
}: ProductsManagerProps) {
  const [search, setSearch] = React.useState("")
  const [categoryFilter, setCategoryFilter] = React.useState("all")
  const [statusFilter, setStatusFilter] = React.useState("all")
  const [dialogOpen, setDialogOpen] = React.useState(openNewOnMount)
  const [editing, setEditing] = React.useState<Product | null>(null)
  const [saving, setSaving] = React.useState(false)
  const [pendingId, setPendingId] = React.useState<string | null>(null)

  const filtered = products.filter((p) => {
    const matchesSearch =
      !search.trim() ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.brand.toLowerCase().includes(search.toLowerCase())
    const matchesCat =
      categoryFilter === "all" || p.category_id === categoryFilter
    const matchesStatus = statusFilter === "all" || p.status === statusFilter
    return matchesSearch && matchesCat && matchesStatus
  })

  function openCreate() {
    setEditing(null)
    setDialogOpen(true)
  }

  function openEdit(product: Product) {
    setEditing(product)
    setDialogOpen(true)
  }

  async function handleSave(formData: FormData) {
    setSaving(true)
    const res = await upsertSellerProductAction(editing?.id ?? null, formData)
    setSaving(false)
    if (res?.error) {
      toast.error(res.error)
      return
    }
    toast.success(editing ? "Product updated" : "Product added")
    setDialogOpen(false)
    setEditing(null)
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Product Management
          </h1>
          <p className="text-sm text-muted-foreground">
            Add, edit, search, hide, or remove your product listings.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/seller/categories">
              <Tags className="me-1.5 size-4" />
              Manage Categories
            </Link>
          </Button>
          <Button type="button" onClick={openCreate}>
            <Plus className="me-1.5 size-4" />
            Add Product
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name or brand..."
            className="ps-9"
          />
        </div>
        <FormSelect
          value={categoryFilter}
          onValueChange={setCategoryFilter}
          aria-label="Filter by category"
          options={[
            { value: "all", label: "All categories" },
            ...categories.map((cat) => ({ value: cat.id, label: cat.name })),
          ]}
        />
        <FormSelect
          value={statusFilter}
          onValueChange={setStatusFilter}
          aria-label="Filter by status"
          options={[
            { value: "all", label: "All statuses" },
            { value: "active", label: "Active" },
            { value: "hidden", label: "Hidden" },
            { value: "removed", label: "Removed" },
          ]}
        />
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No products match your filters. Click &ldquo;Add Product&rdquo; to
            create a listing.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => {
            const busy = pendingId === product.id
            return (
              <Card
                key={product.id}
                className="flex flex-col gap-0 overflow-hidden py-0"
              >
                <div className="aspect-[16/10] overflow-hidden bg-muted">
                  <ProductImage
                    src={product.image_url}
                    alt={product.name}
                    className="size-full"
                  />
                </div>
                <CardHeader className="flex-1 gap-1.5 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      variant={
                        product.status === "active"
                          ? "default"
                          : product.status === "hidden"
                            ? "secondary"
                            : "destructive"
                      }
                      className="capitalize"
                    >
                      {product.status}
                    </Badge>
                    <span className="font-bold text-primary">
                      {formatCurrency(Number(product.price))}
                    </span>
                  </div>
                  <p className="line-clamp-1 font-semibold">{product.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {product.brand} •{" "}
                    {product.categories?.name ?? "Uncategorized"} • Stock:{" "}
                    {product.stock}
                  </p>
                </CardHeader>
                <CardFooter className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => openEdit(product)}
                  >
                    <Pencil className="me-1 size-3" />
                    Edit
                  </Button>
                  {product.status !== "removed" ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      onClick={async () => {
                        setPendingId(product.id)
                        const next =
                          product.status === "active" ? "hidden" : "active"
                        const res = await toggleSellerProductVisibilityAction(
                          product.id,
                          next
                        )
                        setPendingId(null)
                        if (res?.error) toast.error(res.error)
                        else toast.success(`Listing marked ${next}`)
                      }}
                    >
                      {product.status === "active" ? (
                        <>
                          <EyeOff className="me-1 size-3" />
                          Hide
                        </>
                      ) : (
                        <>
                          <Eye className="me-1 size-3" />
                          Publish
                        </>
                      )}
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    size="icon"
                    aria-label="Delete product"
                    variant="ghost"
                    disabled={busy}
                    onClick={async () => {
                      setPendingId(product.id)
                      const res = await deleteSellerProductAction(product.id)
                      setPendingId(null)
                      if (res?.error) toast.error(res.error)
                      else toast.success("Product deleted")
                    }}
                  >
                    <Trash2 className="size-3.5 text-destructive" />
                  </Button>
                </CardFooter>
              </Card>
            )
          })}
        </div>
      )}

      {/* Add / Edit Dialog */}
      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) setEditing(null)
        }}
      >
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Product" : "Add New Product"}
            </DialogTitle>
            <DialogDescription>
              Provide product name, category, brand, price, stock, and image.
            </DialogDescription>
          </DialogHeader>

          <form
            action={handleSave}
            key={editing?.id ?? "new"}
            className="grid gap-3"
          >
            <div className="grid gap-1.5">
              <Label htmlFor="p-name">Product name</Label>
              <Input
                id="p-name"
                name="name"
                defaultValue={editing?.name ?? ""}
                placeholder="Hex Rubber Dumbbell Pair (10 kg)"
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="p-brand">Brand</Label>
                <Input
                  id="p-brand"
                  name="brand"
                  defaultValue={editing?.brand ?? ""}
                  placeholder="Apex Iron"
                  required
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="p-cat">Category</Label>
                <FormSelect
                  id="p-cat"
                  name="categoryId"
                  defaultValue={editing?.category_id ?? ""}
                  options={[
                    { value: "", label: "Uncategorized" },
                    ...categories.map((cat) => ({
                      value: cat.id,
                      label: cat.name,
                    })),
                  ]}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="p-price">Price (?)</Label>
                <Input
                  id="p-price"
                  name="price"
                  type="number"
                  step="0.01"
                  min={0}
                  defaultValue={editing ? String(editing.price) : "29.99"}
                  required
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="p-stock">Stock</Label>
                <Input
                  id="p-stock"
                  name="stock"
                  type="number"
                  min={0}
                  defaultValue={editing ? String(editing.stock) : "15"}
                  required
                />
              </div>
            </div>

            <ImagePicker
              currentUrl={editing?.image_url}
              label="Product image"
              disabled={saving}
            />

            <div className="grid gap-1.5">
              <Label htmlFor="p-desc">Product details</Label>
              <Textarea
                id="p-desc"
                name="description"
                rows={3}
                defaultValue={editing?.description ?? ""}
                placeholder="Materials, dimensions, and intended training use..."
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="p-featured"
                name="isFeatured"
                defaultChecked={editing?.is_featured ?? false}
              />
              <Label htmlFor="p-featured" className="text-xs font-normal">
                Mark as featured in storefront
              </Label>
            </div>

            <DialogFooter className="pt-2">
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="me-1.5 size-4 animate-spin" />
                    Saving...
                  </>
                ) : editing ? (
                  "Save Changes"
                ) : (
                  "Create Listing"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
