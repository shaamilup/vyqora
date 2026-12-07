"use client"

import { useId, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { deleteAccountAction } from "@/app/actions/admin"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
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

interface DeleteAccountDialogProps {
  userId: string
  name: string
  email: string
  shopName?: string
  disabled?: boolean
}

export function DeleteAccountDialog({
  userId,
  name,
  email,
  shopName,
  disabled,
}: DeleteAccountDialogProps) {
  const [open, setOpen] = useState(false)
  const [confirmation, setConfirmation] = useState("")
  const [error, setError] = useState("")
  const [pending, startTransition] = useTransition()
  const inputId = useId()
  const router = useRouter()

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (pending) return
        setOpen(value)
        setConfirmation("")
        setError("")
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="destructive" disabled={disabled}>
          Delete account
        </Button>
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
          <DialogTitle>Permanently delete this account?</DialogTitle>
          <DialogDescription>
            This cannot be undone. The login, profile, files, and related data
            will be deleted. Consumer orders will disappear from sellers&apos;
            history. Seller listings, categories, verification records, and
            order items will be removed from customers&apos; history. Other
            sellers&apos; items and the containing customer orders remain.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1 text-sm break-words">
          <p className="font-medium">{name}</p>
          <p>{email}</p>
          {shopName && <p>Shop: {shopName}</p>}
        </div>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (pending || confirmation !== "DELETE") return
            setError("")
            startTransition(async () => {
              try {
                const result = await deleteAccountAction(userId, confirmation)
                if (result.error) {
                  setError(result.error)
                  return
                }
                setOpen(false)
                setConfirmation("")
                toast.success("Account permanently deleted")
                router.refresh()
              } catch {
                setError(
                  "Deletion could not be confirmed. Some files may already have been removed. Refresh and check the account before retrying."
                )
              }
            })
          }}
        >
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="grid gap-2">
            <Label htmlFor={inputId}>Type DELETE to confirm</Label>
            <Input
              id={inputId}
              value={confirmation}
              autoComplete="off"
              disabled={pending}
              onChange={(event) => setConfirmation(event.target.value)}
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
                setError("")
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={pending || confirmation !== "DELETE"}
            >
              {pending ? "Deleting..." : "Permanently delete account"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
