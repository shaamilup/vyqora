"use client"

import * as React from "react"
import Link from "next/link"
import { Loader2 } from "lucide-react"

import { resetPasswordAction, type AuthActionState } from "@/app/actions/auth"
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

export function ResetPasswordForm() {
  const [state, action, pending] = React.useActionState<
    AuthActionState | undefined,
    FormData
  >(resetPasswordAction, undefined)

  return (
    <Card className="min-w-0 [--card-spacing:--spacing(5)] sm:[--card-spacing:--spacing(6)]">
      <CardHeader className="gap-3">
        <CardTitle className="text-xl">Choose a new password</CardTitle>
        <CardDescription>
          Enter a strong password of at least 8 characters.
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

          <div className="grid min-w-0 content-start gap-2">
            <Label htmlFor="password">New password</Label>
            <PasswordInput
              visibilityLabel="new password"
              id="password"
              name="password"
              required
              minLength={8}
            />
          </div>
          <div className="grid min-w-0 content-start gap-2">
            <Label htmlFor="confirmPassword">Confirm new password</Label>
            <PasswordInput
              visibilityLabel="confirm password"
              id="confirmPassword"
              name="confirmPassword"
              required
              minLength={8}
            />
          </div>
        </CardContent>
        <CardFooter className="flex flex-col items-stretch gap-4">
          <Button type="submit" disabled={pending}>
            {pending ? (
              <>
                <Loader2 className="me-2 size-4 animate-spin" />
                Updating...
              </>
            ) : (
              "Update Password"
            )}
          </Button>
          <Link
            href="/"
            className="inline-flex min-h-10 items-center justify-center text-center text-sm text-muted-foreground hover:text-foreground"
          >
            Continue to app
          </Link>
        </CardFooter>
      </form>
    </Card>
  )
}
