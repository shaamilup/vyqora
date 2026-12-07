"use client"

import * as React from "react"
import { KeyRound, Loader2, LogOut } from "lucide-react"

import {
  changePasswordAction,
  type ActionFeedback,
} from "@/app/actions/account"
import { signOutAction } from "@/app/actions/auth"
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
import { PasswordInput } from "@/components/password-input"
import { Label } from "@/components/ui/label"

export function AccountSecurityCard({
  showLogout = true,
}: {
  showLogout?: boolean
}) {
  const [state, action, pending] = React.useActionState<
    ActionFeedback | undefined,
    FormData
  >(changePasswordAction, undefined)

  return (
    <Card className="h-fit min-w-0 [--card-spacing:--spacing(5)] sm:[--card-spacing:--spacing(6)]">
      <CardHeader className="gap-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <KeyRound className="size-4 text-primary" />
          Account Security
        </CardTitle>
        <CardDescription>
          {showLogout
            ? "Update your password or sign out of your current session."
            : "Update your account password."}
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
              <Label htmlFor="new-password">New password</Label>
              <PasswordInput
                visibilityLabel="new password"
                id="new-password"
                name="password"
                minLength={8}
                placeholder="Min 8 characters"
                required
              />
            </div>
            <div className="grid min-w-0 content-start gap-2">
              <Label htmlFor="confirm-new-password">Confirm password</Label>
              <PasswordInput
                visibilityLabel="confirm password"
                id="confirm-new-password"
                name="confirmPassword"
                minLength={8}
                placeholder="Repeat password"
                required
              />
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
          <Button type="submit" disabled={pending}>
            {pending ? (
              <>
                <Loader2 className="me-1.5 size-3.5 animate-spin" />
                Updating...
              </>
            ) : (
              "Change Password"
            )}
          </Button>
        </CardFooter>
      </form>

      {showLogout ? (
        <div className="border-t border-border px-5 py-5 sm:px-6 sm:py-6">
          <form action={signOutAction}>
            <Button type="submit" variant="destructive">
              <LogOut className="me-1.5 size-4" />
              Logout of VYQORA
            </Button>
          </form>
        </div>
      ) : null}
    </Card>
  )
}
