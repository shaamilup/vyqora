"use client"

import * as React from "react"
import Link from "next/link"
import { Loader2, ShoppingBag, Store } from "lucide-react"

import { signUpAction, type AuthActionState } from "@/app/actions/auth"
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
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { PhoneInput } from "@/components/phone-input"
import { PasswordInput } from "@/components/password-input"
import { Label } from "@/components/ui/label"

interface RegisterFormProps {
  initialRole?: "consumer" | "seller"
}

export function RegisterForm({ initialRole = "consumer" }: RegisterFormProps) {
  const [role, setRole] = React.useState<"consumer" | "seller">(initialRole)
  const [acceptedTerms, setAcceptedTerms] = React.useState(false)
  const [state, action, pending] = React.useActionState<
    AuthActionState | undefined,
    FormData
  >(signUpAction, undefined)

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
          {role === "seller"
            ? "Create Seller Account"
            : "Create Consumer Account"}
        </CardTitle>
        <CardDescription>
          {role === "seller"
            ? "Launch your fitness store on VYQORA and start listing products."
            : "Join VYQORA to shop fitness essentials and track wellness goals."}
        </CardDescription>
      </CardHeader>

      <form
        action={action}
        onReset={() => setAcceptedTerms(false)}
        className="grid min-w-0 gap-5 sm:gap-6"
      >
        <input type="hidden" name="role" value={role} />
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
            <Label htmlFor="name">Full name</Label>
            <Input
              id="name"
              name="name"
              placeholder="Alex Rivera"
              autoComplete="name"
              required
            />
          </div>

          {role === "seller" ? (
            <div className="grid min-w-0 content-start gap-2">
              <Label htmlFor="shopName">Shop name</Label>
              <Input
                id="shopName"
                name="shopName"
                placeholder="Apex Athletics Studio"
                required
              />
            </div>
          ) : null}

          <div className="grid items-start gap-4 sm:grid-cols-2 sm:gap-5">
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
              <Label htmlFor="phone">Phone number</Label>
              <PhoneInput id="phone" name="phone" autoComplete="tel" />
            </div>
          </div>

          <div className="grid items-start gap-4 sm:grid-cols-2 sm:gap-5">
            <div className="grid min-w-0 content-start gap-2">
              <Label htmlFor="password">Password</Label>
              <PasswordInput
                id="password"
                name="password"
                placeholder="Min 8 characters"
                autoComplete="new-password"
                required
              />
            </div>
            <div className="grid min-w-0 content-start gap-2">
              <Label htmlFor="confirmPassword">Confirm password</Label>
              <PasswordInput
                visibilityLabel="confirm password"
                id="confirmPassword"
                name="confirmPassword"
                placeholder="Repeat password"
                autoComplete="new-password"
                required
              />
            </div>
          </div>

          <div className="flex items-start gap-3 pt-1">
            <Checkbox
              id="acceptedTerms"
              name="acceptedTerms"
              checked={acceptedTerms}
              onCheckedChange={(checked) => setAcceptedTerms(checked === true)}
              disabled={pending}
              className="mt-0.5 shrink-0"
              required
            />
            <Label
              htmlFor="acceptedTerms"
              className="min-w-0 flex-1 text-sm leading-relaxed font-normal text-muted-foreground"
            >
              I agree to the VYQORA Terms of Service and Privacy Policy, and
              understand AI fitness guidance is educational only.
            </Label>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col items-stretch gap-4">
          <Button type="submit" disabled={pending || !acceptedTerms}>
            {pending ? (
              <>
                <Loader2 className="me-2 size-4 animate-spin" />
                Creating account...
              </>
            ) : (
              "Create Account"
            )}
          </Button>

          <p className="text-center text-sm leading-relaxed text-muted-foreground">
            Already have an account?{" "}
            <Link
              href={`/login?role=${role}`}
              className="font-medium text-primary hover:underline"
            >
              Sign in
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  )
}
