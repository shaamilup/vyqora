import { appendSafetyNotes, evaluateFitnessPrompt } from "./fitness-guardrails"

export function generateFitnessFallbackReply(message: string): string {
  const check = evaluateFitnessPrompt(message)
  if (!check.allowed) {
    return check.reply
  }

  const lower = message.toLowerCase()
  let reply = ""

  if (
    lower.includes("workout") ||
    lower.includes("beginner") ||
    lower.includes("routine")
  ) {
    reply = [
      "Here is a balanced 25-minute beginner full-body workout plan you can do 3 days a week (with a rest or light walk day between sessions):",
      "",
      "1. Warm-up (4 min): March in place, arm circles, and gentle torso twists.",
      "2. Goblet or Bodyweight Squats: 3 sets x 10 reps (60s rest).",
      "3. Incline Push-Ups (wall or sturdy bench): 3 sets x 8–10 reps (60s rest).",
      "4. Resistance Band Rows or Bent-Over Light Dumbbell Rows: 3 sets x 12 reps.",
      "5. Forearm or Knee Plank: 3 rounds x 20–30 seconds.",
      "6. Cool-down (3 min): Slow breathing and calf/hamstring stretches.",
      "",
      "Tip: Focus on smooth, controlled form before adding weight, and you can log this routine inside your VYQORA Workout Planner.",
    ].join("\n")
  } else if (
    lower.includes("meal") ||
    lower.includes("ingredient") ||
    lower.includes("recipe") ||
    lower.includes("breakfast") ||
    lower.includes("lunch") ||
    lower.includes("dinner") ||
    lower.includes("protein")
  ) {
    reply = [
      "Here are practical, balanced meal ideas built around simple whole ingredients:",
      "",
      "• Quick Protein Bowl: Cooked quinoa or brown rice + grilled chicken, chickpeas, or tofu + roasted mixed veggies + olive oil & lemon drizzle.",
      "• 5-Minute Recovery Oats: Rolled oats soaked with Greek yogurt (or fortified soy yogurt), berries, chia seeds, and cinnamon.",
      "• Savory Egg & Greens Wrap: Whole-grain tortilla filled with scrambled eggs or black beans, spinach, tomatoes, and avocado.",
      "",
      "Aim to pair a lean protein source, colorful vegetables or fruit, and a steady energy carbohydrate—then save your favorite in VYQORA Meal Ideas.",
    ].join("\n")
  } else if (
    lower.includes("water") ||
    lower.includes("hydrat") ||
    lower.includes("habit") ||
    lower.includes("consisten") ||
    lower.includes("goal")
  ) {
    reply = [
      "Building consistency works best when habits feel small and repeatable:",
      "",
      "• Anchor hydration: Drink 1 glass (250–300 ml) right after waking up and keep a bottle near your workspace.",
      "• Set a minimum baseline: On busy days, aim for a 10-minute walk or stretch instead of skipping movement completely.",
      "• Track weekly wins: Log your hydration and meals in the VYQORA Water & Meal Tracker and review your Goals tab every Sunday.",
    ].join("\n")
  } else if (
    lower.includes("equipment") ||
    lower.includes("dumbbell") ||
    lower.includes("band") ||
    lower.includes("mat") ||
    lower.includes("safe")
  ) {
    reply = [
      "General fitness equipment safety checklist:",
      "",
      "• Inspect first: Check resistance bands for small tears and ensure collars or handles on dumbbells are secure.",
      "• Clear your space: Leave at least an arm's length of clear floor space around your mat.",
      "• Control the tempo: Avoid locking out joints abruptly or using momentum to swing weights—start light and build gradually.",
    ].join("\n")
  } else {
    reply = [
      "I am here to help you shop, train, and evolve safely! Ask me about:",
      "• Creating a beginner-friendly weekly workout plan",
      "• Practical meal ideas from ingredients you already have",
      "• Safe equipment form for dumbbells, resistance bands, or mats",
      "• Hydration, sleep recovery, and realistic goal-tracking habits",
    ].join("\n")
  }

  return appendSafetyNotes(reply, {
    isFoodTopic: check.isFoodTopic,
    hasCautionNote: check.hasCautionNote,
  })
}
