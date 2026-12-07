import { UsersTable, type AdminUserRow } from "@/components/admin/users-table"
import { requireRole } from "@/lib/auth"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export default async function AdminUsersPage() {
  const session = await requireRole(["admin"])
  const supabase = await createSupabaseServerClient()

  let users: AdminUserRow[] = []
  if (supabase) {
    const { data } = await supabase
      .from("profiles")
      .select("*, seller_profiles(shop_name)")
      .order("created_at", { ascending: false })
    users = (data as AdminUserRow[] | null) ?? []
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">User Management</h1>
        <p className="text-sm text-muted-foreground">
          Search accounts, inspect roles, and activate or suspend platform
          access.
        </p>
      </div>
      <UsersTable users={users} currentAdminId={session.userId} />
    </div>
  )
}
