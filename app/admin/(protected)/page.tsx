import Link from "next/link"
import {
  Activity,
  ArrowRight,
  Box,
  ClipboardList,
  Flag,
  Store,
  Users,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { requireRole } from "@/lib/auth"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { AdminActivityLog } from "@/lib/types/database"

export const dynamic = "force-dynamic"

export default async function AdminDashboardPage() {
  await requireRole(["admin"])
  const supabase = await createSupabaseServerClient()

  let totalUsers = 0
  let totalSellers = 0
  let totalConsumers = 0
  let totalProducts = 0
  let totalOrders = 0
  let openReports = 0
  let recentLogs: AdminActivityLog[] = []

  if (supabase) {
    const [profilesRes, productsRes, ordersRes, reportsRes, logsRes] =
      await Promise.all([
        supabase.from("profiles").select("role"),
        supabase.from("products").select("id", { count: "exact", head: true }),
        supabase.from("orders").select("id", { count: "exact", head: true }),
        supabase
          .from("reports")
          .select("id", { count: "exact", head: true })
          .in("status", ["open", "in_review"]),
        supabase
          .from("admin_activity_logs")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(8),
      ])

    const profiles = profilesRes.data ?? []
    totalUsers = profiles.length
    totalSellers = profiles.filter((p) => p.role === "seller").length
    totalConsumers = profiles.filter((p) => p.role === "consumer").length
    totalProducts = productsRes.count ?? 0
    totalOrders = ordersRes.count ?? 0
    openReports = reportsRes.count ?? 0
    recentLogs = (logsRes.data as AdminActivityLog[] | null) ?? []
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Platform-wide overview across users, sellers, product listings,
          orders, and moderation reports.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Users className="size-4 text-primary" />
              Total Users
            </CardDescription>
            <CardTitle className="text-2xl">{totalUsers}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {totalConsumers} consumers • {totalSellers} sellers
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Box className="size-4 text-primary" />
              Marketplace Listings
            </CardDescription>
            <CardTitle className="text-2xl">{totalProducts}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Moderate listings in Listings & Categories
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <ClipboardList className="size-4 text-primary" />
              Platform Orders
            </CardDescription>
            <CardTitle className="text-2xl">{totalOrders}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {openReports} open reports / support requests
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Administration Tools</CardTitle>
            <CardDescription>
              Direct links to platform governance sections.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2.5 sm:grid-cols-2">
            <Button asChild variant="outline" className="justify-between">
              <Link href="/admin/users">
                <span className="flex items-center gap-2">
                  <Users className="size-4 text-primary" />
                  User Management
                </span>
                <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="justify-between">
              <Link href="/admin/sellers">
                <span className="flex items-center gap-2">
                  <Store className="size-4 text-primary" />
                  Seller Management
                </span>
                <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="justify-between">
              <Link href="/admin/products">
                <span className="flex items-center gap-2">
                  <Box className="size-4 text-primary" />
                  Product Moderation
                </span>
                <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="justify-between">
              <Link href="/admin/reports">
                <span className="flex items-center gap-2">
                  <Flag className="size-4 text-primary" />
                  Reports ({openReports})
                </span>
                <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="size-4 text-primary" />
              Recent Admin Activity Log
            </CardTitle>
            <CardDescription>
              Recorded governance and moderation actions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {recentLogs.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No admin activity logged yet.
              </p>
            ) : (
              recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{log.action}</p>
                    <p className="text-muted-foreground">
                      {log.target_type} •{" "}
                      {new Date(log.created_at).toLocaleString()}
                    </p>
                  </div>
                  <Badge variant="outline" className="shrink-0">
                    {log.target_type}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
