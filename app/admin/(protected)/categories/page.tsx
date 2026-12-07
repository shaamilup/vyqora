import { CategoriesManager } from "@/components/admin/categories-manager"
import { requireRole } from "@/lib/auth"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { Category } from "@/lib/types/database"

export const dynamic = "force-dynamic"

export default async function AdminCategoriesPage() {
  await requireRole(["admin"])
  const supabase = await createSupabaseServerClient()

  let categories: Category[] = []
  if (supabase) {
    const { data } = await supabase
      .from("categories")
      .select("*")
      .order("sort_order")
    categories = (data as Category[] | null) ?? []
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Category Management
        </h1>
        <p className="text-sm text-muted-foreground">
          Create, edit, and organize VYQORA shop categories.
        </p>
      </div>
      <CategoriesManager categories={categories} />
    </div>
  )
}
