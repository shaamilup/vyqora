"use client"

import * as React from "react"
import Link from "next/link"
import { Loader2, ShoppingBag, Store } from "lucide-react"

import { signInAction, type AuthActionState } from "@/app/actions/auth"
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

interface LoginFormProps {
  initialRole?: "consumer" | "seller"
}

export function LoginForm({ initialRole = "consumer" }: LoginFormProps) {
  const [role, setRole] = React.useState<"consumer" | "seller">(initialRole)
  const [state, action, pending] = React.useActionState<
    AuthActionState | undefined,
    FormData
  >(signInAction, undefined)

  return (
    <Card className="min-w-0 [--card-spacing:--spacing(5)] sm:[--card-spacing:--spacing(6)]">
      <CardHeader className="gap-3">
        <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-1">
          <Button
            type="button"
            variant={role === "consumer" ? "default" : "ghost"}
            onClick={() => setRole("consumer")}
          >
            <ShoppingBag className="me-1.5 size-3.5" />
            Consumer
          </Button>
          <Button
            type="button"
            variant={role === "seller" ? "default" : "ghost"}
            onClick={() => setRole("seller")}
          >
            <Store className="me-1.5 size-3.5" />
            Seller
          </Button>
        </div>
        <CardTitle className="pt-2 text-xl">
          {role === "seller" ? "Seller Login" : "Consumer Login"}
        </CardTitle>
        <CardDescription>
          {role === "seller"
            ? "Sign in to manage your shop, listings, and customer orders."
            : "Sign in to shop fitness gear, track habits, and chat with your AI guide."}
        </CardDescription>
      </CardHeader>

      <form action={action} className="grid min-w-0 gap-5 sm:gap-6">
        <input type="hidden" name="expectedRole" value={role} />
        <CardContent className="grid gap-5">
          {state?.error ? (
            <Alert variant="destructive">
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="grid min-w-0 content-start gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </div>

          <div className="grid min-w-0 content-start gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="password">Password</Label>
              <Link
                href="/forgot-password"
                className="text-xs text-primary hover:underline"
              >
                Forgot password?
              </Link>
            </div>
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
                Signing in...
              </>
            ) : (
              "Login"
            )}
          </Button>

          <p className="text-center text-sm leading-relaxed text-muted-foreground">
            New to VYQORA?{" "}
            <Link
              href={`/register?role=${role}`}
              className="font-medium text-primary hover:underline"
            >
              Create {role === "seller" ? "Seller" : "Consumer"} Account
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  )
}
