"use client"

import * as React from "react"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface FormSelectProps {
  id?: string
  name?: string
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  options: { value: string; label: string }[]
  placeholder?: string
  "aria-label"?: string
  required?: boolean
  disabled?: boolean
  className?: string
}

const EMPTY_VALUE = "__empty__"

export function FormSelect({
  id,
  name,
  value,
  defaultValue = "",
  onValueChange,
  options,
  placeholder = "Select an option",
  "aria-label": ariaLabel,
  required,
  disabled,
  className,
}: FormSelectProps) {
  const [selected, setSelected] = React.useState(defaultValue)
  const trigger = React.useRef<HTMLButtonElement>(null)
  const current = value ?? selected

  React.useEffect(() => {
    const form = trigger.current?.closest("form")
    const reset = () => setSelected(defaultValue)
    form?.addEventListener("reset", reset)
    return () => form?.removeEventListener("reset", reset)
  }, [defaultValue])

  return (
    <>
      {name ? (
        <input type="hidden" name={name} value={current} disabled={disabled} />
      ) : null}
      <Select
        value={current || EMPTY_VALUE}
        onValueChange={(next) => {
          const decoded = next === EMPTY_VALUE ? "" : next
          setSelected(decoded)
          onValueChange?.(decoded)
        }}
        required={required}
        disabled={disabled}
      >
        <SelectTrigger
          ref={trigger}
          id={id}
          aria-label={ariaLabel}
          className={className}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem
              key={option.value || EMPTY_VALUE}
              value={option.value || EMPTY_VALUE}
              disabled={required && !option.value}
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  )
}
