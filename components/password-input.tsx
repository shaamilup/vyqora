"use client"

import * as React from "react"
import { Eye, EyeOff } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

type PasswordInputProps = Omit<
  React.ComponentProps<typeof Input>,
  "type" | "ref"
> & {
  visibilityLabel?: string
}

export function PasswordInput({
  className,
  id,
  disabled,
  visibilityLabel = "password",
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = React.useState(false)
  const generatedId = React.useId()
  const inputId = id ?? generatedId
  const input = React.useRef<HTMLInputElement>(null)
  const toggleLabel = `${visible ? "Hide" : "Show"} ${visibilityLabel}`

  React.useEffect(() => {
    const form = input.current?.closest("form")
    const reset = () => setVisible(false)
    form?.addEventListener("reset", reset)
    return () => form?.removeEventListener("reset", reset)
  }, [])

  return (
    <div className="relative min-w-0">
      <Input
        {...props}
        ref={input}
        id={inputId}
        type={visible ? "text" : "password"}
        disabled={disabled}
        className={cn(
          "pe-10 [&::-ms-clear]:hidden [&::-ms-reveal]:hidden",
          className
        )}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="absolute inset-y-0 end-0 rounded-s-none text-muted-foreground hover:text-foreground"
        aria-label={toggleLabel}
        aria-controls={inputId}
        aria-pressed={visible}
        title={toggleLabel}
        disabled={disabled}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setVisible((current) => !current)}
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </Button>
    </div>
  )
}
