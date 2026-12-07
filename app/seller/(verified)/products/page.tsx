import { ProductsManager } from "@/components/seller/products-manager"
import { requireVerifiedSeller } from "@/lib/auth"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { Category, Product } from "@/lib/types/database"

export const dynamic = "force-dynamic"

export default async function SellerProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>
}) {
  const session = await requireVerifiedSeller()
  const params = await searchParams
  const supabase = await createSupabaseServerClient()

  let products: Product[] = []
  let categories: Category[] = []

  if (supabase) {
    const [pRes, cRes] = await Promise.all([
      supabase
        .from("products")
        .select("*, categories(id, name, slug)")
        .eq("seller_id", session.userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("categories")
        .select("*")
        .eq("seller_id", session.userId)
        .order("sort_order"),
    ])

    products = (pRes.data as Product[] | null) ?? []
    categories = (cRes.data as Category[] | null) ?? []
  }

  return (
    <ProductsManager
      products={products}
      categories={categories}
      openNewOnMount={params.new === "1"}
    />
  )
}
