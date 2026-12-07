import { WellnessHub } from "@/components/consumer/wellness-hub"
import { requireRole } from "@/lib/auth"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type {
  FitnessGoal,
  MealIdea,
  TrackerEntry,
  WorkoutPlan,
} from "@/lib/types/database"

export const dynamic = "force-dynamic"

export default async function ConsumerWellnessPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  const session = await requireRole(["consumer"])
  const params = await searchParams
  const supabase = await createSupabaseServerClient()

  let workouts: WorkoutPlan[] = []
  let meals: MealIdea[] = []
  let trackerEntries: TrackerEntry[] = []
  let goals: FitnessGoal[] = []

  if (supabase) {
    const [wRes, mRes, tRes, gRes] = await Promise.all([
      supabase
        .from("workout_plans")
        .select("*")
        .eq("user_id", session.userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("meal_ideas")
        .select("*")
        .eq("user_id", session.userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("tracker_entries")
        .select("*")
        .eq("user_id", session.userId)
        .order("created_at", { ascending: false })
        .limit(40),
      supabase
        .from("fitness_goals")
        .select("*")
        .eq("user_id", session.userId)
        .order("created_at", { ascending: false }),
    ])

    workouts = (wRes.data as WorkoutPlan[] | null) ?? []
    meals = (mRes.data as MealIdea[] | null) ?? []
    trackerEntries = (tRes.data as TrackerEntry[] | null) ?? []
    goals = (gRes.data as FitnessGoal[] | null) ?? []
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Fitness & Wellness Suite
        </h1>
        <p className="text-sm text-muted-foreground">
          Plan beginner workouts, save practical meals, track daily hydration,
          and hit your personal goals.
        </p>
      </div>

      <WellnessHub
        initialTab={params.tab ?? "workouts"}
        workouts={workouts}
        meals={meals}
        trackerEntries={trackerEntries}
        goals={goals}
      />
    </div>
  )
}
