"use client"

import * as React from "react"
import {
  CheckCircle2,
  Droplets,
  Dumbbell,
  Plus,
  Sparkles,
  Target,
  Trash2,
  Utensils,
} from "lucide-react"
import { FormSelect } from "@/components/form-select"
import { toast } from "sonner"

import {
  createGoalAction,
  createMealIdeaAction,
  createWorkoutPlanAction,
  deleteGoalAction,
  deleteMealIdeaAction,
  deleteTrackerEntryAction,
  deleteWorkoutPlanAction,
  incrementGoalAction,
  logMealEntryAction,
  logWaterAction,
  toggleWorkoutPlanAction,
} from "@/app/actions/consumer"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import type {
  FitnessGoal,
  MealIdea,
  TrackerEntry,
  WorkoutPlan,
} from "@/lib/types/database"

interface WellnessHubProps {
  initialTab: string
  workouts: WorkoutPlan[]
  meals: MealIdea[]
  trackerEntries: TrackerEntry[]
  goals: FitnessGoal[]
}

const VALID_TABS = new Set(["workouts", "meals", "tracker", "goals"])

export function WellnessHub({
  initialTab,
  workouts,
  meals,
  trackerEntries,
  goals,
}: WellnessHubProps) {
  const defaultTab = VALID_TABS.has(initialTab) ? initialTab : "workouts"
  const [mealFilter, setMealFilter] = React.useState("All")
  const [quickIngredients, setQuickIngredients] = React.useState("")
  const [suggestedIdea, setSuggestedIdea] = React.useState<string | null>(null)
  const [isPending, startTransition] = React.useTransition()

  const today = new Date().toISOString().slice(0, 10)
  const todayWaterMl = trackerEntries
    .filter((e) => e.entry_date === today && e.entry_type === "water")
    .reduce((sum, e) => sum + e.amount_ml, 0)
  const waterGoalMl = 2500
  const waterPct = Math.min(100, Math.round((todayWaterMl / waterGoalMl) * 100))

  const todayMeals = trackerEntries.filter(
    (e) => e.entry_date === today && e.entry_type === "meal"
  )

  const filteredMeals =
    mealFilter === "All"
      ? meals
      : meals.filter((m) => m.preference_tag === mealFilter)

  function buildIngredientSuggestion() {
    const raw = quickIngredients.trim()
    if (!raw) {
      toast.error("Enter a few ingredients you have on hand first.")
      return
    }
    setSuggestedIdea(
      `Balanced Bowl using ${raw}: Pair your main protein or legume with cooked whole grains or leafy greens, season with herbs and olive oil, and add a side of fresh fruit or yogurt. Note: Check personal food allergies and cook/store proteins at safe temperatures.`
    )
  }

  return (
    <Tabs defaultValue={defaultTab} className="w-full gap-5">
      <div className="overflow-x-auto">
        <TabsList>
          <TabsTrigger value="workouts">
            <Dumbbell className="me-1.5 size-3.5" />
            Workouts
          </TabsTrigger>
          <TabsTrigger value="meals">
            <Utensils className="me-1.5 size-3.5" />
            Meal Ideas
          </TabsTrigger>
          <TabsTrigger value="tracker">
            <Droplets className="me-1.5 size-3.5" />
            Water & Meals
          </TabsTrigger>
          <TabsTrigger value="goals">
            <Target className="me-1.5 size-3.5" />
            Goals
          </TabsTrigger>
        </TabsList>
      </div>

      {/* Workout Planner */}
      <TabsContent value="workouts" className="grid gap-6 lg:grid-cols-5">
        <Card className="h-fit lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Add Workout Plan</CardTitle>
            <CardDescription>
              Schedule a safe activity plan with sets, reps, and duration.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              action={async (fd) => {
                const res = await createWorkoutPlanAction(fd)
                if (res?.error) toast.error(res.error)
                else toast.success("Workout plan saved")
              }}
              className="grid gap-3"
            >
              <div className="grid gap-1.5">
                <Label htmlFor="w-title">Routine title</Label>
                <Input
                  id="w-title"
                  name="title"
                  placeholder="Upper Body Mobility & Strength"
                  required
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="w-day">Day / Schedule</Label>
                <Input
                  id="w-day"
                  name="dayLabel"
                  placeholder="Monday / Wednesday"
                  defaultValue="Today"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="w-ex">Primary exercise</Label>
                <Input
                  id="w-ex"
                  name="exerciseName"
                  placeholder="Goblet Squat or Incline Push-Up"
                  required
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="grid gap-1.5">
                  <Label htmlFor="w-sets">Sets</Label>
                  <Input id="w-sets" name="sets" defaultValue="3" />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="w-reps">Reps</Label>
                  <Input id="w-reps" name="reps" defaultValue="10" />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="w-dur">Duration</Label>
                  <Input id="w-dur" name="duration" defaultValue="15 min" />
                </div>
              </div>
              <Button type="submit" className="mt-1">
                <Plus className="me-1.5 size-4" />
                Save Workout
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="grid gap-3 lg:col-span-3">
          {workouts.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No workouts planned yet. Add a beginner-friendly routine on the
                left.
              </CardContent>
            </Card>
          ) : (
            workouts.map((plan) => (
              <Card key={plan.id}>
                <CardContent className="flex items-start justify-between gap-3 p-4">
                  <div className="flex items-start gap-3">
                    <Checkbox
                      checked={plan.completed}
                      aria-label={`Mark ${plan.title} completed`}
                      onCheckedChange={(checked) => {
                        startTransition(async () => {
                          await toggleWorkoutPlanAction(
                            plan.id,
                            Boolean(checked)
                          )
                        })
                      }}
                      className="mt-1"
                    />
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={
                            plan.completed
                              ? "font-semibold line-through opacity-70"
                              : "font-semibold"
                          }
                        >
                          {plan.title}
                        </p>
                        <Badge variant="outline" className="text-[11px]">
                          {plan.day_label}
                        </Badge>
                      </div>
                      <ul className="space-y-0.5 text-xs text-muted-foreground">
                        {(plan.exercises ?? []).map((ex, i) => (
                          <li key={i}>
                            • {ex.name} — {ex.sets} sets × {ex.reps} reps (
                            {ex.duration})
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={isPending}
                    aria-label="Delete workout plan"
                    onClick={() => {
                      startTransition(async () => {
                        await deleteWorkoutPlanAction(plan.id)
                      })
                    }}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </TabsContent>

      {/* Meal Ideas */}
      <TabsContent value="meals" className="grid gap-6 lg:grid-cols-5">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="size-4 text-primary" />
                Quick Ingredient Helper
              </CardTitle>
              <CardDescription>
                List ingredients you have to spark a practical meal idea.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3">
              <Input
                value={quickIngredients}
                onChange={(e) => setQuickIngredients(e.target.value)}
                placeholder="eggs, spinach, oats, chickpeas..."
              />
              <Button
                type="button"
                variant="secondary"
                onClick={buildIngredientSuggestion}
              >
                Suggest Meal Idea
              </Button>
              {suggestedIdea ? (
                <Alert className="border-primary/40 bg-primary/10">
                  <AlertDescription className="text-xs leading-relaxed">
                    {suggestedIdea}
                  </AlertDescription>
                </Alert>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Save Meal Idea</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                action={async (fd) => {
                  const res = await createMealIdeaAction(fd)
                  if (res?.error) toast.error(res.error)
                  else toast.success("Meal idea saved")
                }}
                className="grid gap-3"
              >
                <div className="grid gap-1.5">
                  <Label htmlFor="m-title">Meal title</Label>
                  <Input
                    id="m-title"
                    name="title"
                    placeholder="Chickpea & Greens Power Bowl"
                    required
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="m-pref">Preference</Label>
                  <FormSelect
                    id="m-pref"
                    name="preferenceTag"
                    defaultValue="Balanced"
                    options={[
                      "Balanced",
                      "High Protein",
                      "Plant-Based",
                      "Quick Prep",
                    ].map((value) => ({ value, label: value }))}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="m-ing">Ingredients</Label>
                  <Input
                    id="m-ing"
                    name="ingredients"
                    placeholder="Chickpeas, quinoa, cucumber, lemon"
                    required
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="m-notes">Prep notes</Label>
                  <Textarea
                    id="m-notes"
                    name="notes"
                    rows={2}
                    placeholder="Rinse chickpeas, toss with lemon & olive oil."
                  />
                </div>
                <Button type="submit">
                  <Plus className="me-1.5 size-4" />
                  Save Meal Idea
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-3 lg:col-span-3">
          <div className="flex flex-wrap gap-2">
            {[
              "All",
              "Balanced",
              "High Protein",
              "Plant-Based",
              "Quick Prep",
            ].map((tag) => (
              <Button
                key={tag}
                type="button"
                variant={mealFilter === tag ? "default" : "outline"}
                onClick={() => setMealFilter(tag)}
              >
                {tag}
              </Button>
            ))}
          </div>

          {filteredMeals.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No saved meal ideas for this filter yet.
              </CardContent>
            </Card>
          ) : (
            filteredMeals.map((meal) => (
              <Card key={meal.id}>
                <CardContent className="flex items-start justify-between gap-3 p-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold">{meal.title}</p>
                      <Badge variant="secondary" className="text-[11px]">
                        {meal.preference_tag}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      <strong className="text-foreground">Ingredients:</strong>{" "}
                      {meal.ingredients}
                    </p>
                    {meal.notes ? (
                      <p className="text-xs text-muted-foreground">
                        {meal.notes}
                      </p>
                    ) : null}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      startTransition(async () => {
                        await deleteMealIdeaAction(meal.id)
                      })
                    }}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </TabsContent>

      {/* Water & Meal Tracker */}
      <TabsContent value="tracker" className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-base">
              <span className="flex items-center gap-2">
                <Droplets className="size-4 text-primary" />
                Today&apos;s Hydration
              </span>
              <span className="text-sm font-bold text-primary">
                {todayWaterMl} / {waterGoalMl} ml
              </span>
            </CardTitle>
            <CardDescription>
              Tap to log water intake for {today}.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <Progress value={waterPct} className="h-2.5" />
            <div className="flex flex-wrap gap-2">
              {[250, 500, 750].map((ml) => (
                <Button
                  key={ml}
                  type="button"
                  variant="outline"
                  disabled={isPending}
                  onClick={() => {
                    startTransition(async () => {
                      await logWaterAction(ml)
                      toast.success(`Logged +${ml} ml water`)
                    })
                  }}
                >
                  + {ml} ml
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Log Today&apos;s Meal</CardTitle>
            <CardDescription>
              Keep a simple daily record of balanced meals and snacks.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <form
              action={async (fd) => {
                const res = await logMealEntryAction(fd)
                if (res?.error) toast.error(res.error)
                else toast.success("Meal logged")
              }}
              className="flex flex-col gap-2 sm:flex-row"
            >
              <Input
                name="label"
                placeholder="Grilled chicken salad / Oatmeal"
                required
                className="sm:flex-1"
              />
              <Input
                name="calories"
                type="number"
                min={0}
                placeholder="kcal (opt.)"
              />
              <Button type="submit">Log</Button>
            </form>

            <div className="space-y-2">
              {todayMeals.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No meals logged today yet.
                </p>
              ) : (
                todayMeals.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm"
                  >
                    <div>
                      <p className="font-medium">{entry.label}</p>
                      {entry.calories > 0 ? (
                        <p className="text-xs text-muted-foreground">
                          ~{entry.calories} kcal
                        </p>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        startTransition(async () => {
                          await deleteTrackerEntryAction(entry.id)
                        })
                      }}
                    >
                      <Trash2 className="size-3.5 text-destructive" />
                    </Button>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      {/* Goals & Progress */}
      <TabsContent value="goals" className="grid gap-6 lg:grid-cols-5">
        <Card className="h-fit lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Create Fitness Goal</CardTitle>
            <CardDescription>
              Set a clear, measurable target and track steady progress.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              action={async (fd) => {
                const res = await createGoalAction(fd)
                if (res?.error) toast.error(res.error)
                else toast.success("Goal created")
              }}
              className="grid gap-3"
            >
              <div className="grid gap-1.5">
                <Label htmlFor="g-title">Goal title</Label>
                <Input
                  id="g-title"
                  name="title"
                  placeholder="Weekly Strength Sessions"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="grid gap-1.5">
                  <Label htmlFor="g-target">Target</Label>
                  <Input
                    id="g-target"
                    name="targetValue"
                    type="number"
                    min={1}
                    defaultValue={4}
                    required
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="g-unit">Unit</Label>
                  <Input
                    id="g-unit"
                    name="unit"
                    defaultValue="sessions"
                    required
                  />
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="g-cat">Category</Label>
                <Input id="g-cat" name="category" defaultValue="Workout" />
              </div>
              <Button type="submit">
                <Plus className="me-1.5 size-4" />
                Add Goal
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="grid gap-3 lg:col-span-3">
          {goals.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No goals set yet. Create your first wellness target!
              </CardContent>
            </Card>
          ) : (
            goals.map((goal) => {
              const pct = Math.min(
                100,
                Math.round(
                  (Number(goal.current_value) / Number(goal.target_value)) * 100
                )
              )
              return (
                <Card key={goal.id}>
                  <CardContent className="grid gap-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold">{goal.title}</p>
                          {goal.status === "completed" ? (
                            <Badge className="gap-1">
                              <CheckCircle2 className="size-3" />
                              Completed
                            </Badge>
                          ) : (
                            <Badge variant="outline">{goal.category}</Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {goal.current_value} / {goal.target_value} {goal.unit}{" "}
                          ({pct}%)
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          startTransition(async () => {
                            await deleteGoalAction(goal.id)
                          })
                        }}
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                    <Progress value={pct} className="h-2" />
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isPending}
                        onClick={() => {
                          startTransition(async () => {
                            await incrementGoalAction(
                              goal.id,
                              Number(goal.current_value) + 1,
                              Number(goal.target_value)
                            )
                          })
                        }}
                      >
                        +1 {goal.unit}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )
            })
          )}
        </div>
      </TabsContent>
    </Tabs>
  )
}
