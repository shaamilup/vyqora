import { z } from "zod"

export const INDIAN_PHONE_ERROR =
  "Enter a valid 10-digit Indian phone number, optionally prefixed with +91."

export function normalizeIndianPhone(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return ""
  if (!/^\+?[\d\s()-]+$/.test(trimmed)) return null
  if (trimmed.startsWith("+") && !trimmed.startsWith("+91")) return null

  let digits = trimmed.replace(/\D/g, "")
  if (trimmed.startsWith("+")) {
    if (digits.length !== 12) return null
    digits = digits.slice(2)
  } else if (digits.length === 12 && digits.startsWith("91"))
    digits = digits.slice(2)
  else if (digits.length === 11 && digits.startsWith("0"))
    digits = digits.slice(1)

  return /^[1-9]\d{9}$/.test(digits) ? `+91${digits}` : null
}

export function formatIndianPhone(value: string): string {
  const normalized = normalizeIndianPhone(value)
  if (!normalized) return value
  return `+91 ${normalized.slice(3, 8)} ${normalized.slice(8)}`
}

export const indianPhoneSchema = z.string().transform((value, context) => {
  const normalized = normalizeIndianPhone(value)
  if (normalized === null) {
    context.addIssue({ code: "custom", message: INDIAN_PHONE_ERROR })
    return z.NEVER
  }
  return normalized
})
