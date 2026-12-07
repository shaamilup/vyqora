"use client"

import * as React from "react"
import { ImagePlus } from "lucide-react"

import { ProductImage } from "@/components/product-image"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { IMAGE_ACCEPT, MAX_IMAGE_BYTES } from "@/lib/image-upload"

export function ImagePicker({
  currentUrl,
  label = "Image",
  disabled = false,
}: {
  currentUrl?: string | null
  label?: string
  disabled?: boolean
}) {
  const id = React.useId()
  const input = React.useRef<HTMLInputElement>(null)
  const [preview, setPreview] = React.useState<string | null>(null)
  const [remove, setRemove] = React.useState(false)
  const [error, setError] = React.useState("")
  React.useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview]
  )
  React.useEffect(() => {
    const form = input.current?.closest("form")
    const reset = () => {
      setPreview(null)
      setRemove(false)
      setError("")
    }
    form?.addEventListener("reset", reset)
    return () => form?.removeEventListener("reset", reset)
  }, [])
  const image = preview ?? (!remove ? currentUrl : null)

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <input type="hidden" name="removeImage" value={String(remove)} />
      {image ? (
        <ProductImage
          key={image}
          src={image}
          alt={`${label} preview`}
          className="size-24 rounded-lg border border-border object-cover"
        />
      ) : (
        <div className="flex size-24 items-center justify-center rounded-lg border border-dashed border-border bg-muted">
          <ImagePlus className="size-7 text-muted-foreground" />
        </div>
      )}
      <Input
        ref={input}
        id={id}
        type="file"
        name="imageFile"
        accept={IMAGE_ACCEPT}
        disabled={disabled}
        aria-describedby={`${id}-hint`}
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (!file) return
          if (
            !IMAGE_ACCEPT.split(",").includes(file.type) ||
            file.size > MAX_IMAGE_BYTES ||
            !file.size
          ) {
            setError("Choose a JPEG, PNG, or WebP image up to 5 MB.")
            event.target.value = ""
            setPreview(null)
            return
          }
          setError("")
          setRemove(false)
          setPreview(URL.createObjectURL(file))
        }}
      />
      <p id={`${id}-hint`} className="text-xs text-muted-foreground">
        JPEG, PNG, or WebP, up to 5 MB. Uploaded when you save.
      </p>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {image ? (
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={() => {
            if (input.current) input.current.value = ""
            setPreview(null)
            setRemove(true)
            setError("")
          }}
        >
          Remove image
        </Button>
      ) : null}
    </div>
  )
}
