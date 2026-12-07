"use client"

import * as React from "react"
import { Camera, Loader2 } from "lucide-react"
import { toast } from "sonner"

import { updateProfilePictureAction } from "@/app/actions/profile-picture"
import { ImagePicker } from "@/components/image-picker"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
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

export function ProfilePictureEditor({
  name,
  currentUrl,
  label = "Profile picture",
}: {
  name: string
  currentUrl?: string | null
  label?: string
}) {
  const [open, setOpen] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState("")
  const initials =
    name
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "VQ"

  async function handleSave(formData: FormData) {
    setSaving(true)
    setError("")
    try {
      const result = await updateProfilePictureAction(formData)
      if (result.error) setError(result.error)
      else {
        setOpen(false)
        toast.success(result.success ?? "Picture updated.")
      }
    } catch {
      setError("Your picture could not be saved. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!saving) {
          setOpen(next)
          setError("")
        }
      }}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label={`Edit ${label.toLowerCase()}`}
          title={`Edit ${label.toLowerCase()}`}
          className="relative shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <Avatar className="size-14 border border-primary/40">
            <AvatarImage src={currentUrl || undefined} alt={name} />
            <AvatarFallback className="bg-primary/15 font-bold text-primary">
              {initials}
            </AvatarFallback>
          </Avatar>
          <span
            aria-hidden="true"
            className="absolute end-0 bottom-0 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-background"
          >
            <Camera className="size-3" />
          </span>
        </button>
      </DialogTrigger>
      <DialogContent
        className="max-h-[90svh] overflow-y-auto sm:max-w-md"
        showCloseButton={!saving}
        onEscapeKeyDown={(event) => {
          if (saving) event.preventDefault()
        }}
        onInteractOutside={(event) => {
          if (saving) event.preventDefault()
        }}
      >
        <DialogHeader>
          <DialogTitle>Edit {label.toLowerCase()}</DialogTitle>
          <DialogDescription>
            Choose and preview an image, then save your picture. You can also
            remove your current picture.
          </DialogDescription>
        </DialogHeader>
        <form action={handleSave} className="space-y-4">
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          <ImagePicker
            currentUrl={currentUrl}
            label={label}
            disabled={saving}
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save picture"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
