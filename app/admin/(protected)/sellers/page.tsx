import {
  SellersTable,
  type AdminSellerRow,
} from "@/components/admin/sellers-table"
import { requireRole } from "@/lib/auth"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export default async function AdminSellersPage() {
  await requireRole(["admin"])
  const supabase = await createSupabaseServerClient()

  let rows: AdminSellerRow[] = []
  if (supabase) {
    const [sellersRes, productsRes, verificationRes] = await Promise.all([
      supabase
        .from("seller_profiles")
        .select("*, profiles(name, email, status)")
        .order("created_at", { ascending: false }),
      supabase.from("products").select("seller_id"),
      supabase.from("seller_verifications").select("seller_id,status"),
    ])

    const counts = new Map<string, number>()
    for (const p of productsRes.data ?? []) {
      counts.set(p.seller_id, (counts.get(p.seller_id) ?? 0) + 1)
    }

    rows = ((sellersRes.data as unknown as AdminSellerRow[] | null) ?? []).map(
      (s) => ({
        ...s,
        productCount: counts.get(s.user_id) ?? 0,
        verificationStatus:
          verificationRes.data?.find((v) => v.seller_id === s.user_id)
            ?.status ?? "not_started",
      })
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Seller Management</h1>
        <p className="text-sm text-muted-foreground">
          Review seller storefronts, product counts, and manage shop status.
        </p>
      </div>
      <SellersTable sellers={rows} />
    </div>
  )
}
