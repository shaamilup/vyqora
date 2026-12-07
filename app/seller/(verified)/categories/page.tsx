import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { CategoriesManager } from "@/components/admin/categories-manager"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { requireVerifiedSeller } from "@/lib/auth"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { Category } from "@/lib/types/database"

export const dynamic = "force-dynamic"

export default async function SellerCategoriesPage() {
  const session = await requireVerifiedSeller()
  const supabase = await createSupabaseServerClient()
  const result = supabase
    ? await supabase
        .from("categories")
        .select("*")
        .eq("seller_id", session.userId)
        .order("sort_order")
        .order("name")
    : null
  return (
    <div className="space-y-6">
      <Button asChild variant="ghost">
        <Link href="/seller/products">
          <ArrowLeft className="me-1.5 size-4 rtl:rotate-180" />
          Back to Products
        </Link>
      </Button>
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Manage Categories</h1>
        <p className="text-sm text-muted-foreground">
          Create, edit, and organize categories for your shop. Removing a
          category keeps its products under Uncategorized.
        </p>
      </div>
      {!result || result.error ? (
        <Alert variant="destructive">
          <AlertDescription>
            Categories could not be loaded. Please try again.
          </AlertDescription>
        </Alert>
      ) : (
        <CategoriesManager
          categories={(result.data as Category[]) ?? []}
          scope="seller"
        />
      )}
    </div>
  )
}
