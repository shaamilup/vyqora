import { ProductsModerationTable } from "@/components/admin/products-moderation-table"
import { requireRole } from "@/lib/auth"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { Product } from "@/lib/types/database"

export const dynamic = "force-dynamic"

export default async function AdminProductsPage() {
  await requireRole(["admin"])
  const supabase = await createSupabaseServerClient()

  let products: Product[] = []
  if (supabase) {
    const { data } = await supabase
      .from("products")
      .select(
        "*, categories(id, name, slug), seller_profiles!products_seller_profile_fkey(shop_name, shop_status)"
      )
      .order("created_at", { ascending: false })
    products = (data as Product[] | null) ?? []
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Product Moderation
        </h1>
        <p className="text-sm text-muted-foreground">
          Review, approve, hide, or remove marketplace listings.
        </p>
      </div>
      <ProductsModerationTable products={products} />
    </div>
  )
}
