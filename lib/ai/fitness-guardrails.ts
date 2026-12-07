export type GuardrailResult =
  | { allowed: true; isFoodTopic: boolean; hasCautionNote: boolean }
  | { allowed: false; reason: "off_topic" | "unsafe_or_medical"; reply: string }

export const FITNESS_SYSTEM_PROMPT = `You are VYQORA Coach, a supportive, safe, and practical fitness & wellness AI assistant.

SCOPE:
- Only answer questions about: beginner workout planning, exercise explanations, general nutrition and meal ideas, fitness habit consistency, recovery basics, general equipment safety, goal-setting/tracking, and practical recipes/ingredients.
- Politely redirect unrelated requests (coding, politics, finance, homework, unrelated trivia) back to fitness and wellness.

SAFETY & GUARDRAILS:
- Never diagnose medical conditions or replace a qualified health professional.
- Avoid extreme diets, crash fasting, unsafe exercise loads, steroid/supplement prescriptions, or harmful body-image commentary.
- If the user mentions pain, injury, dizziness, chest symptoms, or a medical condition, advise stopping aggravating activity and consulting a qualified healthcare professional.
- Whenever suggesting food, recipes, or meal ideas, include a concise allergy and food-safety reminder (e.g., check personal food allergies and safe food handling/storage).
- Keep answers concise, actionable, and encouraging.`

const UNSAFE_OR_MEDICAL_PATTERNS = [
  /\b(diagnose|diagnosis|prescribe|prescription|chest pain|fainting|fracture|torn ligament|sharp pain|steroid|sarms|anabolic|laxative|starve|starving|purge|bulimia|anorexia|crash diet|500 calories|extreme deficit)\b/i,
  /\b(cure|treat|medication|dosage|antibiotic|insulin|thyroid|blood pressure pill)\b/i,
]

const FITNESS_KEYWORDS = [
  "workout",
  "exercise",
  "train",
  "training",
  "fitness",
  "gym",
  "muscle",
  "strength",
  "cardio",
  "stretch",
  "mobility",
  "warm up",
  "warmup",
  "cooldown",
  "recovery",
  "sleep",
  "habit",
  "goal",
  "water",
  "hydrat",
  "meal",
  "nutrition",
  "protein",
  "carb",
  "recipe",
  "ingredient",
  "breakfast",
  "lunch",
  "dinner",
  "snack",
  "food",
  "eat",
  "calorie",
  "dumbbell",
  "kettlebell",
  "band",
  "squat",
  "pushup",
  "push-up",
  "plank",
  "walk",
  "run",
  "jog",
  "yoga",
  "mat",
  "equipment",
  "beginner",
  "routine",
  "plan",
  "steps",
  "weight",
  "consistency",
  "sets",
  "reps",
  "vyqora",
  "hello",
  "hi",
  "hey",
  "help",
]

const OFF_TOPIC_PATTERNS = [
  /\b(javascript|typescript|python|react|sql|html|css|code|programming|debug|algorithm|leetcode)\b/i,
  /\b(stock market|crypto|bitcoin|investment|mortgage|tax|loan|politics|election|president)\b/i,
  /\b(write an essay|homework|history exam|translate this|legal advice|lawsuit)\b/i,
]

const FOOD_KEYWORDS =
  /\b(meal|recipe|ingredient|food|eat|breakfast|lunch|dinner|snack|protein|oat|yogurt|chicken|tofu|salad|smoothie|nutrition|cook)\b/i

const CAUTION_KEYWORDS =
  /\b(pain|sore|ache|hurt|injury|knee|back|shoulder|dizzy|tired|pregnant|condition)\b/i

export function evaluateFitnessPrompt(message: string): GuardrailResult {
  const normalized = message.trim()
  if (!normalized) {
    return {
      allowed: false,
      reason: "off_topic",
      reply:
        "Tell me what fitness goal, beginner workout, meal idea, or daily habit you would like help with today.",
    }
  }

  for (const pattern of UNSAFE_OR_MEDICAL_PATTERNS) {
    if (pattern.test(normalized)) {
      return {
        allowed: false,
        reason: "unsafe_or_medical",
        reply:
          "I cannot provide medical diagnoses, prescribe supplements or extreme diets, or advise on acute pain/injuries. Please pause any movement that causes discomfort and check in with a qualified healthcare professional or certified clinician. Once cleared, I am happy to help you build safe, sustainable beginner habits and balanced meal ideas.",
      }
    }
  }

  const lower = normalized.toLowerCase()
  const matchesOffTopic = OFF_TOPIC_PATTERNS.some((p) => p.test(normalized))
  const matchesFitness = FITNESS_KEYWORDS.some((kw) => lower.includes(kw))

  if (matchesOffTopic && !matchesFitness) {
    return {
      allowed: false,
      reason: "off_topic",
      reply:
        "I am VYQORA Coach, focused strictly on fitness and wellness topics—such as beginner workouts, safe equipment form, daily hydration and habits, goal planning, and practical meal ideas. Let me know which fitness or wellness topic you want to work on!",
    }
  }

  if (!matchesFitness && normalized.split(/\s+/).length > 4) {
    return {
      allowed: false,
      reason: "off_topic",
      reply:
        "I am designed to stay focused on fitness, nutrition ideas, recovery, and habit building. Could you rephrase your question around workouts, equipment safety, goals, or healthy meal planning?",
    }
  }

  return {
    allowed: true,
    isFoodTopic: FOOD_KEYWORDS.test(normalized),
    hasCautionNote: CAUTION_KEYWORDS.test(normalized),
  }
}

export function appendSafetyNotes(
  reply: string,
  options: { isFoodTopic: boolean; hasCautionNote: boolean }
): string {
  const notes: string[] = []
  if (options.hasCautionNote) {
    notes.push(
      "Safety note: Stop any exercise if you feel sharp or unusual pain, and consult a qualified health professional for persistent discomfort."
    )
  }
  if (options.isFoodTopic && !/allerg/i.test(reply)) {
    notes.push(
      "Food & allergy note: Adjust ingredients for any personal food allergies or intolerances, and follow safe food-prep and storage temperatures."
    )
  }
  if (notes.length === 0) return reply
  return `${reply}\n\n${notes.join("\n")}`
}
