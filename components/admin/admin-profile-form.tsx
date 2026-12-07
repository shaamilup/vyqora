"use client"

import * as React from "react"
import { Loader2, ShieldCheck } from "lucide-react"

import { updateAdminProfileAction } from "@/app/actions/admin"
import { ImagePicker } from "@/components/image-picker"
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
import type { Profile } from "@/lib/types/database"

export function AdminProfileForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = React.useActionState<
    { error?: string; success?: string } | undefined,
    FormData
  >(updateAdminProfileAction, undefined)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ShieldCheck className="size-4 text-primary" />
          Administrator Profile
        </CardTitle>
        <CardDescription>
          Manage your platform owner display name and contact details.
        </CardDescription>
      </CardHeader>
      <form action={action}>
        <CardContent className="grid gap-3">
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

          <ImagePicker
            currentUrl={profile.avatar_url}
            label="Profile picture"
            disabled={pending}
          />
          <div className="grid gap-1.5">
            <Label htmlFor="ap-name">Name</Label>
            <Input
              id="ap-name"
              name="name"
              defaultValue={profile.name}
              required
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="ap-phone">Contact phone</Label>
            <PhoneInput
              id="ap-phone"
              name="phone"
              defaultValue={profile.phone ?? ""}
            />
          </div>
        </CardContent>
        <CardFooter className="pt-4">
          <Button type="submit" disabled={pending}>
            {pending ? (
              <>
                <Loader2 className="me-1.5 size-3.5 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Admin Profile"
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
