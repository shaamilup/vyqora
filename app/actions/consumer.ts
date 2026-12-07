"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { requireRole } from "@/lib/auth"
import { consumerProfileSchema } from "@/lib/consumer-profile"
import { indianPhoneSchema } from "@/lib/phone"
import { createSupabaseServerClient } from "@/lib/supabase/server"

const cartAddSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.coerce.number().int().min(1).max(50),
})

const checkoutSchema = z.object({
  shippingAddress: z.string().trim().min(5, "Please enter a delivery address."),
  notes: z.string().trim().optional(),
})

export async function addToCartAction(productId: string, quantity = 1) {
  const session = await requireRole(["consumer"])
  const parsed = cartAddSchema.safeParse({ productId, quantity })
  if (!parsed.success) {
    return { error: "Invalid product or quantity." }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }

  const { data: product } = await supabase
    .from("products")
    .select("id, stock, status")
    .eq("id", parsed.data.productId)
    .single<{ id: string; stock: number; status: string }>()

  if (!product || product.status !== "active") {
    return { error: "Product is no longer available." }
  }

  const { data: existing } = await supabase
    .from("cart_items")
    .select("id, quantity")
    .eq("consumer_id", session.userId)
    .eq("product_id", parsed.data.productId)
    .maybeSingle<{ id: string; quantity: number }>()

  const nextQty = (existing?.quantity ?? 0) + parsed.data.quantity
  if (nextQty > product.stock) {
    return { error: `Only ${product.stock} left in stock.` }
  }

  if (existing) {
    const { error } = await supabase
      .from("cart_items")
      .update({ quantity: nextQty })
      .eq("id", existing.id)
    if (error) return { error: error.message }
  } else {
    const { error } = await supabase.from("cart_items").insert({
      consumer_id: session.userId,
      product_id: parsed.data.productId,
      quantity: parsed.data.quantity,
    })
    if (error) return { error: error.message }
  }

  revalidatePath("/consumer", "layout")
  revalidatePath("/consumer/cart")
  return { success: true }
}

export async function updateCartQuantityAction(
  cartItemId: string,
  quantity: number
) {
  const session = await requireRole(["consumer"])
  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }

  if (quantity <= 0) {
    await supabase
      .from("cart_items")
      .delete()
      .eq("id", cartItemId)
      .eq("consumer_id", session.userId)
  } else {
    await supabase
      .from("cart_items")
      .update({ quantity })
      .eq("id", cartItemId)
      .eq("consumer_id", session.userId)
  }

  revalidatePath("/consumer", "layout")
  revalidatePath("/consumer/cart")
  return { success: true }
}

export async function removeFromCartAction(cartItemId: string) {
  const session = await requireRole(["consumer"])
  const supabase = await createSupabaseServerClient()
  if (!supabase) return

  await supabase
    .from("cart_items")
    .delete()
    .eq("id", cartItemId)
    .eq("consumer_id", session.userId)

  revalidatePath("/consumer", "layout")
  revalidatePath("/consumer/cart")
}

export async function placeOrderAction(
  _prev: { error?: string } | undefined,
  formData: FormData
): Promise<{ error?: string }> {
  await requireRole(["consumer"])

  const parsed = checkoutSchema.safeParse({
    shippingAddress: formData.get("shippingAddress"),
    notes: formData.get("notes") || "",
  })

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid checkout form.",
    }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }

  const { error } = await supabase.rpc("place_consumer_order", {
    p_shipping_address: parsed.data.shippingAddress,
    p_notes: parsed.data.notes ?? "",
  })

  if (error) {
    return { error: error.message }
  }

  revalidatePath("/consumer", "layout")
  revalidatePath("/consumer/cart")
  revalidatePath("/consumer/orders")
  revalidatePath("/seller/orders")
  redirect("/consumer/orders?placed=1")
}

export async function createWorkoutPlanAction(formData: FormData) {
  const session = await requireRole(["consumer"])
  const title = String(formData.get("title") ?? "").trim()
  const dayLabel = String(formData.get("dayLabel") ?? "Today").trim()
  const exerciseName = String(formData.get("exerciseName") ?? "").trim()
  const sets = String(formData.get("sets") ?? "3").trim()
  const reps = String(formData.get("reps") ?? "10").trim()
  const duration = String(formData.get("duration") ?? "15 min").trim()

  if (!title || !exerciseName) {
    return { error: "Workout title and exercise name are required." }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }

  const { error } = await supabase.from("workout_plans").insert({
    user_id: session.userId,
    title,
    day_label: dayLabel || "Today",
    exercises: [{ name: exerciseName, sets, reps, duration }],
    completed: false,
  })

  if (error) return { error: error.message }
  revalidatePath("/consumer/wellness")
  return { success: true }
}

export async function toggleWorkoutPlanAction(
  planId: string,
  completed: boolean
) {
  const session = await requireRole(["consumer"])
  const supabase = await createSupabaseServerClient()
  if (!supabase) return

  await supabase
    .from("workout_plans")
    .update({ completed })
    .eq("id", planId)
    .eq("user_id", session.userId)

  revalidatePath("/consumer/wellness")
}

export async function deleteWorkoutPlanAction(planId: string) {
  const session = await requireRole(["consumer"])
  const supabase = await createSupabaseServerClient()
  if (!supabase) return

  await supabase
    .from("workout_plans")
    .delete()
    .eq("id", planId)
    .eq("user_id", session.userId)

  revalidatePath("/consumer/wellness")
}

export async function createMealIdeaAction(formData: FormData) {
  const session = await requireRole(["consumer"])
  const title = String(formData.get("title") ?? "").trim()
  const ingredients = String(formData.get("ingredients") ?? "").trim()
  const notes = String(formData.get("notes") ?? "").trim()
  const preferenceTag = String(
    formData.get("preferenceTag") ?? "Balanced"
  ).trim()

  if (!title || !ingredients) {
    return { error: "Meal title and ingredients are required." }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }

  const { error } = await supabase.from("meal_ideas").insert({
    user_id: session.userId,
    title,
    ingredients,
    notes,
    preference_tag: preferenceTag || "Balanced",
  })

  if (error) return { error: error.message }
  revalidatePath("/consumer/wellness")
  return { success: true }
}

export async function deleteMealIdeaAction(mealId: string) {
  const session = await requireRole(["consumer"])
  const supabase = await createSupabaseServerClient()
  if (!supabase) return

  await supabase
    .from("meal_ideas")
    .delete()
    .eq("id", mealId)
    .eq("user_id", session.userId)

  revalidatePath("/consumer/wellness")
}

export async function logWaterAction(amountMl: number) {
  const session = await requireRole(["consumer"])
  const supabase = await createSupabaseServerClient()
  if (!supabase) return

  const today = new Date().toISOString().slice(0, 10)
  await supabase.from("tracker_entries").insert({
    user_id: session.userId,
    entry_date: today,
    entry_type: "water",
    label: `Hydration (+${amountMl} ml)`,
    amount_ml: Math.max(50, Math.min(2000, amountMl)),
    calories: 0,
  })

  revalidatePath("/consumer/wellness")
  revalidatePath("/consumer/profile")
  revalidatePath("/consumer")
}

export async function logMealEntryAction(formData: FormData) {
  const session = await requireRole(["consumer"])
  const label = String(formData.get("label") ?? "").trim()
  const calories = Number(formData.get("calories") ?? 0)
  if (!label) return { error: "Meal description is required." }

  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }

  const today = new Date().toISOString().slice(0, 10)
  const { error } = await supabase.from("tracker_entries").insert({
    user_id: session.userId,
    entry_date: today,
    entry_type: "meal",
    label,
    amount_ml: 0,
    calories:
      Number.isFinite(calories) && calories >= 0 ? Math.round(calories) : 0,
  })

  if (error) return { error: error.message }
  revalidatePath("/consumer/wellness")
  revalidatePath("/consumer/profile")
  revalidatePath("/consumer")
  return { success: true }
}

export async function deleteTrackerEntryAction(entryId: string) {
  const session = await requireRole(["consumer"])
  const supabase = await createSupabaseServerClient()
  if (!supabase) return

  await supabase
    .from("tracker_entries")
    .delete()
    .eq("id", entryId)
    .eq("user_id", session.userId)

  revalidatePath("/consumer/wellness")
  revalidatePath("/consumer/profile")
  revalidatePath("/consumer")
}

export async function createGoalAction(formData: FormData) {
  const session = await requireRole(["consumer"])
  const title = String(formData.get("title") ?? "").trim()
  const category = String(formData.get("category") ?? "Workout").trim()
  const targetValue = Number(formData.get("targetValue") ?? 1)
  const unit = String(formData.get("unit") ?? "sessions").trim()
  const targetDate = String(formData.get("targetDate") ?? "").trim() || null

  if (!title || !Number.isFinite(targetValue) || targetValue <= 0) {
    return { error: "Provide a goal title and positive target value." }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }

  const { error } = await supabase.from("fitness_goals").insert({
    user_id: session.userId,
    title,
    category,
    target_value: targetValue,
    current_value: 0,
    unit: unit || "units",
    target_date: targetDate,
    status: "active",
  })

  if (error) return { error: error.message }
  revalidatePath("/consumer/wellness")
  revalidatePath("/consumer/profile")
  revalidatePath("/consumer")
  return { success: true }
}

export async function incrementGoalAction(
  goalId: string,
  nextValue: number,
  targetValue: number
) {
  const session = await requireRole(["consumer"])
  const supabase = await createSupabaseServerClient()
  if (!supabase) return

  const clamped = Math.max(0, nextValue)
  const status = clamped >= targetValue ? "completed" : "active"

  await supabase
    .from("fitness_goals")
    .update({ current_value: clamped, status })
    .eq("id", goalId)
    .eq("user_id", session.userId)

  revalidatePath("/consumer/wellness")
  revalidatePath("/consumer/profile")
  revalidatePath("/consumer")
}

export async function deleteGoalAction(goalId: string) {
  const session = await requireRole(["consumer"])
  const supabase = await createSupabaseServerClient()
  if (!supabase) return

  await supabase
    .from("fitness_goals")
    .delete()
    .eq("id", goalId)
    .eq("user_id", session.userId)

  revalidatePath("/consumer/wellness")
  revalidatePath("/consumer/profile")
  revalidatePath("/consumer")
}

export async function updateConsumerProfileAction(
  _prev: { error?: string; success?: string } | undefined,
  formData: FormData
) {
  const session = await requireRole(["consumer"])
  const fields = [
    "name",
    "phone",
    "dateOfBirth",
    "gender",
    "heightCm",
    "weightKg",
    "goalFocus",
    "activityLevel",
    "dietaryPreference",
    "foodPreference",
    "allergies",
  ]
  const parsed = consumerProfileSchema.safeParse(
    Object.fromEntries(
      fields.map((field) => [field, String(formData.get(field) ?? "").trim()])
    )
  )
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid profile information.",
    }
  }
  const values = parsed.data
  const phone = indianPhoneSchema.safeParse(values.phone)
  if (!phone.success) return { error: phone.error.issues[0].message }

  const supabase = await createSupabaseServerClient()
  if (!supabase) return { error: "Supabase unavailable." }

  const { error } = await supabase
    .from("profiles")
    .update({
      name: values.name,
      phone: phone.data,
      preferences: {
        ...session.profile.preferences,
        date_of_birth: values.dateOfBirth,
        gender: values.gender,
        height_cm: values.heightCm,
        weight_kg: values.weightKg,
        goal_focus: values.goalFocus,
        activity_level: values.activityLevel,
        dietary_preference: values.dietaryPreference,
        food_preference: values.foodPreference,
        allergies: values.allergies,
      },
    })
    .eq("id", session.userId)

  if (error) return { error: error.message }

  revalidatePath("/consumer", "layout")
  revalidatePath("/consumer/profile")
  revalidatePath("/consumer")
  return { success: "Profile updated!" }
}
