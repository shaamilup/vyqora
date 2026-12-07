import Link from "next/link"
import {
  ArrowRight,
  Droplets,
  Dumbbell,
  Package,
  Target,
  Utensils,
} from "lucide-react"

import { Alert, AlertDescription } from "@/components/ui/alert"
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

export const dynamic = "force-dynamic"

export default async function ConsumerHomePage() {
  const session = await requireRole(["consumer"])
  const supabase = await createSupabaseServerClient()

  let activeGoalsCount = 0
  let completedGoalsCount = 0
  let todayWaterMl = 0
  let ordersCount = 0
  let dashboardError = !supabase

  if (supabase) {
    const today = new Date().toISOString().slice(0, 10)
    const [goalsRes, waterRes, ordersRes] = await Promise.all([
      supabase
        .from("fitness_goals")
        .select("status")
        .eq("user_id", session.userId),
      supabase
        .from("tracker_entries")
        .select("amount_ml")
        .eq("user_id", session.userId)
        .eq("entry_date", today)
        .eq("entry_type", "water"),
      supabase
        .from("orders")
        .select("id", { count: "exact", head: true })
        .eq("consumer_id", session.userId),
    ])

    const goals = goalsRes.data ?? []
    activeGoalsCount = goals.filter((g) => g.status === "active").length
    completedGoalsCount = goals.filter((g) => g.status === "completed").length
    todayWaterMl = (waterRes.data ?? []).reduce(
      (sum, row) => sum + (row.amount_ml ?? 0),
      0
    )
    ordersCount = ordersRes.count ?? 0
    dashboardError = Boolean(
      goalsRes.error || waterRes.error || ordersRes.error
    )
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Fitness & Wellness Tools */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Fitness & Wellness</h2>
          <Button asChild variant="ghost">
            <Link href="/consumer/wellness">
              Open Wellness Suite
              <ArrowRight className="ms-1 size-4 rtl:rotate-180" />
            </Link>
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link href="/consumer/wellness?tab=workouts" className="group">
            <Card className="h-full transition-colors group-hover:border-primary/50">
              <CardHeader className="gap-2">
                <div className="flex size-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <Dumbbell className="size-4" />
                </div>
                <CardTitle className="text-base">Workout Planner</CardTitle>
                <CardDescription>
                  Create safe routines with exercise names, sets, and duration.
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/consumer/wellness?tab=meals" className="group">
            <Card className="h-full transition-colors group-hover:border-primary/50">
              <CardHeader className="gap-2">
                <div className="flex size-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <Utensils className="size-4" />
                </div>
                <CardTitle className="text-base">Meal Ideas</CardTitle>
                <CardDescription>
                  Organize practical meals by preference and ingredients on
                  hand.
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/consumer/wellness?tab=tracker" className="group">
            <Card className="h-full transition-colors group-hover:border-primary/50">
              <CardHeader className="gap-2">
                <div className="flex size-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <Droplets className="size-4" />
                </div>
                <CardTitle className="text-base">
                  Water & Meal Tracker
                </CardTitle>
                <CardDescription>
                  Log daily hydration and meals in seconds.
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/consumer/wellness?tab=goals" className="group">
            <Card className="h-full transition-colors group-hover:border-primary/50">
              <CardHeader className="gap-2">
                <div className="flex size-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <Target className="size-4" />
                </div>
                <CardTitle className="text-base">Goals & Progress</CardTitle>
                <CardDescription>
                  Set realistic milestones and track weekly consistency.
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="consumer-dashboard">
        <h2 id="consumer-dashboard" className="text-lg font-semibold">
          Your Dashboard
        </h2>
        {dashboardError ? (
          <Alert variant="destructive">
            <AlertDescription>
              Your dashboard could not be loaded. Please refresh and try again.
            </AlertDescription>
          </Alert>
        ) : (
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1.5">
                  <Target className="size-4 text-primary" />
                  Goals Summary
                </CardDescription>
                <CardTitle className="text-2xl">
                  {activeGoalsCount} active
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                {completedGoalsCount} completed goals
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1.5">
                  <Droplets className="size-4 text-primary" />
                  Today&apos;s Hydration
                </CardDescription>
                <CardTitle className="text-2xl">{todayWaterMl} ml</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Target: 2,500 ml daily
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1.5">
                  <Package className="size-4 text-primary" />
                  Orders Placed
                </CardDescription>
                <CardTitle className="text-2xl">{ordersCount}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Track deliveries in Orders
              </CardContent>
            </Card>
          </div>
        )}
      </section>
    </div>
  )
}
