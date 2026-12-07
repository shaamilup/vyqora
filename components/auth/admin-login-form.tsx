"use client"

import * as React from "react"
import { Loader2, ShieldCheck } from "lucide-react"

import { adminSignInAction, type AuthActionState } from "@/app/actions/auth"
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
import { PasswordInput } from "@/components/password-input"
import { Label } from "@/components/ui/label"

export function AdminLoginForm() {
  const [state, action, pending] = React.useActionState<
    AuthActionState | undefined,
    FormData
  >(adminSignInAction, undefined)

  return (
    <Card className="min-w-0 border-primary/30 [--card-spacing:--spacing(5)] sm:[--card-spacing:--spacing(6)]">
      <CardHeader className="gap-3">
        <div className="flex size-10 items-center justify-center rounded-lg bg-primary/15 text-primary">
          <ShieldCheck className="size-5" />
        </div>
        <CardTitle className="text-xl">Admin Portal Sign In</CardTitle>
        <CardDescription>
          Restricted platform owner access. Public registration is disabled.
        </CardDescription>
      </CardHeader>
      <form action={action} className="grid min-w-0 gap-5 sm:gap-6">
        <CardContent className="grid gap-5">
          {state?.error ? (
            <Alert variant="destructive">
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="grid min-w-0 content-start gap-2">
            <Label htmlFor="email">Administrator email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="admin@vyqora.app"
              autoComplete="email"
              required
            />
          </div>
          <div className="grid min-w-0 content-start gap-2">
            <Label htmlFor="password">Password</Label>
            <PasswordInput
              id="password"
              name="password"
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
          </div>
        </CardContent>
        <CardFooter className="flex flex-col items-stretch gap-4">
          <Button type="submit" disabled={pending}>
            {pending ? (
              <>
                <Loader2 className="me-2 size-4 animate-spin" />
                Verifying...
              </>
            ) : (
              "Sign In to Admin Dashboard"
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
