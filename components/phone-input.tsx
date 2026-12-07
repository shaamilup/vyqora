"use client"

import type { ComponentProps } from "react"

import { Input } from "@/components/ui/input"
import { formatIndianPhone, indianPhoneSchema } from "@/lib/phone"

export function PhoneInput({
  defaultValue,
  onChange,
  onBlur,
  ...props
}: Omit<ComponentProps<typeof Input>, "type">) {
  return (
    <Input
      placeholder="+91 98765 43210"
      autoComplete="tel"
      {...props}
      type="tel"
      inputMode="tel"
      defaultValue={
        typeof defaultValue === "string"
          ? formatIndianPhone(defaultValue)
          : defaultValue
      }
      onChange={(event) => {
        event.currentTarget.setCustomValidity("")
        onChange?.(event)
      }}
      onBlur={(event) => {
        const input = event.currentTarget
        const result = indianPhoneSchema.safeParse(input.value)
        input.setCustomValidity(
          result.success ? "" : result.error.issues[0].message
        )
        if (result.success) input.value = formatIndianPhone(result.data)
        onBlur?.(event)
      }}
    />
  )
}
