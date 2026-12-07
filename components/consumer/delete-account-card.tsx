"use client"

import * as React from "react"

import { deleteConsumerAccountAction } from "@/app/actions/account"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function DeleteAccountCard() {
  const [open, setOpen] = React.useState(false)
  const [confirmation, setConfirmation] = React.useState("")
  const [state, action, pending] = React.useActionState(
    deleteConsumerAccountAction,
    undefined
  )

  return (
    <Card className="h-fit min-w-0 [--card-spacing:--spacing(5)] sm:[--card-spacing:--spacing(6)]">
      <CardHeader className="gap-2">
        <CardTitle className="text-base">Delete Account</CardTitle>
        <CardDescription>
          Permanently delete your account and related data.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Dialog
          open={open}
          onOpenChange={(value) => {
            if (!pending) {
              setOpen(value)
              setConfirmation("")
            }
          }}
        >
          <DialogTrigger asChild>
            <Button variant="destructive">Delete Account</Button>
          </DialogTrigger>
          <DialogContent
            showCloseButton={!pending}
            onEscapeKeyDown={(event) => {
              if (pending) event.preventDefault()
            }}
            onInteractOutside={(event) => {
              if (pending) event.preventDefault()
            }}
          >
            <DialogHeader>
              <DialogTitle>Permanently delete your account?</DialogTitle>
              <DialogDescription>
                This cannot be undone. Your login, profile, wellness data, cart,
                and orders will be deleted. Your orders will also disappear from
                sellers’ order history.
              </DialogDescription>
            </DialogHeader>
            <form action={action} className="space-y-4">
              {state?.error ? (
                <Alert variant="destructive">
                  <AlertDescription>{state.error}</AlertDescription>
                </Alert>
              ) : null}
              <div className="grid gap-2">
                <Label htmlFor="delete-confirmation">
                  Type DELETE to confirm
                </Label>
                <Input
                  id="delete-confirmation"
                  name="confirmation"
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  autoComplete="off"
                  disabled={pending}
                  required
                />
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  disabled={pending}
                  onClick={() => {
                    setOpen(false)
                    setConfirmation("")
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="destructive"
                  disabled={pending || confirmation !== "DELETE"}
                >
                  {pending ? "Deleting..." : "Permanently Delete Account"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  )
}
