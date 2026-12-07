"use client"

import * as React from "react"
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { deleteCategoryAction, upsertCategoryAction } from "@/app/actions/admin"
import {
  deleteSellerCategoryAction,
  upsertSellerCategoryAction,
} from "@/app/actions/seller-categories"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { Category } from "@/lib/types/database"

export function CategoriesManager({
  categories,
  scope = "admin",
}: {
  categories: Category[]
  scope?: "admin" | "seller"
}) {
  const saveCategory =
    scope === "seller" ? upsertSellerCategoryAction : upsertCategoryAction
  const removeCategory =
    scope === "seller" ? deleteSellerCategoryAction : deleteCategoryAction
  const [editing, setEditing] = React.useState<Category | null>(null)
  const [saving, setSaving] = React.useState(false)
  const [busyId, setBusyId] = React.useState<string | null>(null)

  async function handleSave(formData: FormData) {
    setSaving(true)
    const res = await saveCategory(editing?.id ?? null, formData)
    setSaving(false)
    if (res?.error) {
      toast.error(res.error)
      return
    }
    toast.success(editing ? "Category updated" : "Category created")
    setEditing(null)
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <Card className="h-fit lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-base">
            {editing ? `Edit: ${editing.name}` : "Create Category"}
          </CardTitle>
          <CardDescription>
            {scope === "seller"
              ? "Organize your shop categories and display order."
              : "Organize marketplace shop categories and display order."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            action={handleSave}
            key={editing?.id ?? "new"}
            className="grid gap-3"
          >
            <div className="grid gap-1.5">
              <Label htmlFor="cat-name">Category name</Label>
              <Input
                id="cat-name"
                name="name"
                defaultValue={editing?.name ?? ""}
                placeholder="Cardio & Endurance"
                required
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="cat-slug">Slug (optional auto-generate)</Label>
              <Input
                id="cat-slug"
                name="slug"
                defaultValue={editing?.slug ?? ""}
                placeholder="cardio-endurance"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="cat-order">Sort order</Label>
              <Input
                id="cat-order"
                name="sortOrder"
                type="number"
                min={0}
                defaultValue={editing?.sort_order ?? categories.length + 1}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="cat-desc">Description</Label>
              <Textarea
                id="cat-desc"
                name="description"
                rows={2}
                defaultValue={editing?.description ?? ""}
              />
            </div>
            <div className="flex flex-col gap-2 pt-1 sm:flex-row">
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="me-1.5 size-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Plus className="me-1.5 size-4" />
                    {editing ? "Save Changes" : "Add Category"}
                  </>
                )}
              </Button>
              {editing ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditing(null)}
                >
                  Cancel
                </Button>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-3 lg:col-span-3">
        {categories.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No categories configured yet.
            </CardContent>
          </Card>
        ) : (
          categories.map((cat) => (
            <Card key={cat.id}>
              <CardContent className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0 space-y-0.5">
                  <p className="font-semibold">
                    {cat.name}{" "}
                    <span className="font-mono text-xs font-normal text-muted-foreground">
                      /{cat.slug}
                    </span>
                  </p>
                  <p className="line-clamp-1 text-xs text-muted-foreground">
                    {cat.description || "No description"}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Edit ${cat.name}`}
                    onClick={() => setEditing(cat)}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={busyId === cat.id}
                    aria-label={`Delete ${cat.name}`}
                    onClick={async () => {
                      if (
                        !window.confirm(
                          `Delete ${cat.name}? Its products will remain available under Uncategorized.`
                        )
                      )
                        return
                      setBusyId(cat.id)
                      const res = await removeCategory(cat.id)
                      setBusyId(null)
                      if (res?.error) toast.error(res.error)
                      else {
                        if (editing?.id === cat.id) setEditing(null)
                        toast.success("Category deleted")
                      }
                    }}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
