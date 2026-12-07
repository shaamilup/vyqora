import { z } from "zod"

export const genders = ["male", "female", "other", "prefer_not_to_say"] as const
export const activityLevels = [
  "sedentary",
  "lightly_active",
  "moderately_active",
  "very_active",
  "extremely_active",
] as const
export const foodPreferences = ["vegetarian", "nonvegetarian"] as const

export interface ConsumerPreferences {
  [key: string]: string | boolean | number | undefined
  date_of_birth?: string
  gender?: (typeof genders)[number] | ""
  height_cm?: number | ""
  weight_kg?: number | ""
  goal_focus?: string
  activity_level?: (typeof activityLevels)[number] | ""
  dietary_preference?: string
  food_preference?: (typeof foodPreferences)[number] | ""
  allergies?: string
}

export function calculateAge(dateOfBirth: string, today = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) return null
  const birth = new Date(`${dateOfBirth}T00:00:00Z`)
  if (
    Number.isNaN(birth.getTime()) ||
    birth.toISOString().slice(0, 10) !== dateOfBirth
  )
    return null
  const year = today.getFullYear()
  const month = today.getMonth() + 1
  const day = today.getDate()
  const [birthYear, birthMonth, birthDay] = dateOfBirth.split("-").map(Number)
  const age =
    year -
    birthYear -
    (month < birthMonth || (month === birthMonth && day < birthDay) ? 1 : 0)
  return age < 0 ||
    dateOfBirth >
      `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
    ? null
    : age
}

const optionalMeasurement = z.union([
  z.literal(""),
  z.coerce.number().finite().positive("Measurements must be positive numbers."),
])

export const consumerProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters."),
  phone: z.string().trim(),
  dateOfBirth: z
    .string()
    .refine(
      (value) => value === "" || calculateAge(value) !== null,
      "Please enter a valid date of birth that is not in the future."
    ),
  gender: z.union([z.literal(""), z.enum(genders)]),
  heightCm: optionalMeasurement,
  weightKg: optionalMeasurement,
  goalFocus: z.string().trim().max(500),
  activityLevel: z.union([z.literal(""), z.enum(activityLevels)]),
  dietaryPreference: z.string().trim().max(500),
  foodPreference: z.union([z.literal(""), z.enum(foodPreferences)]),
  allergies: z.string().trim().max(2000),
})
