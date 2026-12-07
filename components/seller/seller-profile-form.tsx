"use client"

import * as React from "react"
import { Loader2, Store } from "lucide-react"

import { FormSelect } from "@/components/form-select"
import { updateSellerProfileAction } from "@/app/actions/seller"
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
import type { Profile, SellerProfile } from "@/lib/types/database"

export function SellerProfileForm({
  profile,
  sellerProfile,
}: {
  profile: Profile
  sellerProfile: SellerProfile | null
}) {
  const [state, action, pending] = React.useActionState<
    { error?: string; success?: string } | undefined,
    FormData
  >(updateSellerProfileAction, undefined)

  return (
    <Card className="h-fit min-w-0 [--card-spacing:--spacing(5)] sm:[--card-spacing:--spacing(6)]">
      <CardHeader className="gap-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Store className="size-4 text-primary" />
          Shop & Seller Details
        </CardTitle>
        <CardDescription>
          Manage your public storefront name, description, and contact details.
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
              <Label htmlFor="sp-name">Owner name</Label>
              <Input
                id="sp-name"
                name="name"
                defaultValue={profile.name}
                required
              />
            </div>
            <div className="grid min-w-0 content-start gap-2">
              <Label htmlFor="sp-shop">Shop name</Label>
              <Input
                id="sp-shop"
                name="shopName"
                defaultValue={sellerProfile?.shop_name ?? ""}
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
            <div className="grid min-w-0 content-start gap-2">
              <Label htmlFor="sp-email">Contact email</Label>
              <Input
                id="sp-email"
                name="contactEmail"
                type="email"
                defaultValue={sellerProfile?.contact_email ?? profile.email}
              />
            </div>
            <div className="grid min-w-0 content-start gap-2">
              <Label htmlFor="sp-phone">Contact phone</Label>
              <PhoneInput
                id="sp-phone"
                name="contactPhone"
                defaultValue={
                  sellerProfile?.contact_phone ?? profile.phone ?? ""
                }
              />
            </div>
          </div>

          <div className="grid min-w-0 content-start gap-2">
            <Label htmlFor="sp-status">Shop status</Label>
            <FormSelect
              id="sp-status"
              name="shopStatus"
              defaultValue={sellerProfile?.shop_status ?? "active"}
              options={[
                { value: "active", label: "Active" },
                { value: "paused", label: "Paused" },
              ]}
            />
          </div>

          <div className="grid min-w-0 content-start gap-2">
            <Label htmlFor="sp-desc">Shop description</Label>
            <Textarea
              className="min-h-28 resize-y"
              id="sp-desc"
              name="description"
              rows={3}
              defaultValue={sellerProfile?.description ?? ""}
              placeholder="Tell shoppers what your fitness brand specializes in..."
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
              "Save Store Settings"
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
