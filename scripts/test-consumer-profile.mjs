import assert from "node:assert/strict"
import { test } from "node:test"

import { calculateAge, consumerProfileSchema } from "../lib/consumer-profile.ts"

const profile = {
  name: "Test Consumer",
  phone: "",
  avatarUrl: "",
  dateOfBirth: "",
  gender: "",
  heightCm: "",
  weightKg: "",
  goalFocus: "",
  activityLevel: "",
  dietaryPreference: "",
  foodPreference: "",
  allergies: "",
}

test("existing consumers can save without filling optional fitness fields", () => {
  assert.equal(consumerProfileSchema.safeParse(profile).success, true)
})

test("age changes on the birthday and handles leap-day birthdays", () => {
  assert.equal(calculateAge("2000-12-05", new Date(2026, 11, 4)), 25)
  assert.equal(calculateAge("2000-12-05", new Date(2026, 11, 5)), 26)
  assert.equal(calculateAge("2000-02-29", new Date(2025, 1, 28)), 24)
  assert.equal(calculateAge("2000-02-29", new Date(2025, 2, 1)), 25)
  assert.equal(calculateAge("2026-12-06", new Date(2026, 11, 5)), null)
  assert.equal(calculateAge("2026-12-05", new Date(2026, 11, 5)), 0)
})

test("invalid and future birth dates are rejected", () => {
  for (const dateOfBirth of [
    "2025-02-29",
    "2000-13-01",
    "not-a-date",
    "2999-01-01",
  ]) {
    assert.equal(
      consumerProfileSchema.safeParse({ ...profile, dateOfBirth }).success,
      false,
      dateOfBirth
    )
  }
})

test("measurements must be finite positive numbers", () => {
  for (const value of ["0", "-1", "Infinity", "NaN", "abc"]) {
    for (const field of ["heightCm", "weightKg"]) {
      assert.equal(
        consumerProfileSchema.safeParse({ ...profile, [field]: value }).success,
        false,
        `${field}: ${value}`
      )
    }
  }
  const parsed = consumerProfileSchema.parse({
    ...profile,
    heightCm: "175.5",
    weightKg: "72.25",
  })
  assert.equal(parsed.heightCm, 175.5)
  assert.equal(parsed.weightKg, 72.25)
})

test("fitness select values are validated and text is trimmed", () => {
  const parsed = consumerProfileSchema.parse({
    ...profile,
    gender: "prefer_not_to_say",
    activityLevel: "moderately_active",
    foodPreference: "vegetarian",
    goalFocus: "  Build strength  ",
    dietaryPreference: "  High protein  ",
    allergies: "  Peanuts  ",
  })
  assert.equal(parsed.goalFocus, "Build strength")
  assert.equal(parsed.dietaryPreference, "High protein")
  assert.equal(parsed.allergies, "Peanuts")
  for (const field of ["gender", "activityLevel", "foodPreference"]) {
    assert.equal(
      consumerProfileSchema.safeParse({ ...profile, [field]: "invalid" })
        .success,
      false
    )
  }
})
