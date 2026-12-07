"use client"

import * as React from "react"
import { Loader2, UserCog } from "lucide-react"

import { FormSelect } from "@/components/form-select"
import { updateConsumerProfileAction } from "@/app/actions/consumer"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { PhoneInput } from "@/components/phone-input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  activityLevels,
  calculateAge,
  foodPreferences,
  genders,
} from "@/lib/consumer-profile"
import type { Profile } from "@/lib/types/database"

export function ConsumerProfileForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = React.useActionState<
    { error?: string; success?: string } | undefined,
    FormData
  >(updateConsumerProfileAction, undefined)

  const goalFocus = String(profile.preferences?.goal_focus ?? "")
  const dietaryPreference = String(
    profile.preferences?.dietary_preference ?? ""
  )
  const [dateOfBirth, setDateOfBirth] = React.useState(
    profile.preferences?.date_of_birth ?? ""
  )
  const age = calculateAge(dateOfBirth)
  const labelFor = (value: string) =>
    value.replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase())

  return (
    <Card className="h-fit min-w-0 [--card-spacing:--spacing(5)] sm:[--card-spacing:--spacing(6)]">
      <CardHeader className="gap-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <UserCog className="size-4 text-primary" />
          Edit Consumer Profile & Preferences
        </CardTitle>
        <CardDescription>
          Update your display name, contact info, and fitness preferences.
        </CardDescription>
      </CardHeader>
      <form action={action} className="grid min-w-0 gap-5 sm:gap-6">
        <CardContent className="grid gap-5">
          {state?.error ? (
            <Alert variant="destructive">
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          ) : null}
          {state?.success ? (
            <Alert className="border-primary/40 bg-primary/10">
              <AlertDescription>{state.success}</AlertDescription>
            </Alert>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
            <div className="grid min-w-0 content-start gap-2">
              <Label htmlFor="cp-name">Full name</Label>
              <Input
                id="cp-name"
                name="name"
                defaultValue={profile.name}
                required
              />
            </div>
            <div className="grid min-w-0 content-start gap-2">
              <Label htmlFor="cp-phone">Phone number</Label>
              <PhoneInput
                id="cp-phone"
                name="phone"
                defaultValue={profile.phone ?? ""}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
            <div className="grid min-w-0 content-start gap-2">
              <Label htmlFor="cp-goal">Fitness goal</Label>
              <Input
                id="cp-goal"
                name="goalFocus"
                defaultValue={goalFocus}
                placeholder="Strength & Mobility"
              />
            </div>
            <div className="grid min-w-0 content-start gap-2">
              <Label htmlFor="cp-diet">Dietary preference</Label>
              <Input
                id="cp-diet"
                name="dietaryPreference"
                defaultValue={dietaryPreference}
                placeholder="High Protein / Balanced"
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
            <div className="grid min-w-0 content-start gap-2">
              <Label htmlFor="cp-dob">Date of birth</Label>
              <Input
                id="cp-dob"
                name="dateOfBirth"
                type="date"
                value={dateOfBirth}
                onChange={(event) => setDateOfBirth(event.target.value)}
              />
              <p className="text-xs text-muted-foreground" aria-live="polite">
                Age: {age === null ? "—" : `${age} years`}
              </p>
            </div>
            <div className="grid min-w-0 content-start gap-2">
              <Label htmlFor="cp-gender">Gender</Label>
              <FormSelect
                id="cp-gender"
                name="gender"
                defaultValue={profile.preferences?.gender ?? ""}
                options={[
                  { value: "", label: "Select gender (optional)" },
                  ...genders.map((value) => ({
                    value,
                    label: labelFor(value),
                  })),
                ]}
              />
            </div>
            <div className="grid min-w-0 content-start gap-2">
              <Label htmlFor="cp-height">Height (cm)</Label>
              <Input
                id="cp-height"
                name="heightCm"
                type="number"
                min="0.01"
                step="any"
                defaultValue={profile.preferences?.height_cm ?? ""}
              />
            </div>
            <div className="grid min-w-0 content-start gap-2">
              <Label htmlFor="cp-weight">Weight (kg)</Label>
              <Input
                id="cp-weight"
                name="weightKg"
                type="number"
                min="0.01"
                step="any"
                defaultValue={profile.preferences?.weight_kg ?? ""}
              />
            </div>
            <div className="grid min-w-0 content-start gap-2">
              <Label htmlFor="cp-activity">Activity level</Label>
              <FormSelect
                id="cp-activity"
                name="activityLevel"
                defaultValue={profile.preferences?.activity_level ?? ""}
                options={[
                  { value: "", label: "Select activity level (optional)" },
                  ...activityLevels.map((value) => ({
                    value,
                    label: labelFor(value),
                  })),
                ]}
              />
            </div>
            <div className="grid min-w-0 content-start gap-2">
              <Label htmlFor="cp-food">Food preference</Label>
              <FormSelect
                id="cp-food"
                name="foodPreference"
                defaultValue={profile.preferences?.food_preference ?? ""}
                options={[
                  { value: "", label: "Select food preference (optional)" },
                  ...foodPreferences.map((value) => ({
                    value,
                    label:
                      value === "vegetarian"
                        ? "Vegetarian (veg)"
                        : "Nonvegetarian (non-veg)",
                  })),
                ]}
              />
            </div>
          </div>
          <div className="grid min-w-0 content-start gap-2">
            <Label htmlFor="cp-allergies">Allergies</Label>
            <Textarea
              className="min-h-28 resize-y"
              id="cp-allergies"
              name="allergies"
              defaultValue={profile.preferences?.allergies ?? ""}
              maxLength={2000}
              placeholder="List any allergies (optional)"
            />
          </div>
        </CardContent>
        <CardFooter className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
          <Button type="submit" disabled={pending}>
            {pending ? (
              <>
                <Loader2 className="me-1.5 size-3.5 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Profile"
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
