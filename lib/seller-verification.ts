import { z } from "zod"

export type VerificationStatus =
  "not_started" | "pending" | "verified" | "rejected"
export type ApplicationStatus = "draft" | "pending" | "verified" | "rejected"
export type DocumentKind = "pan" | "address" | "gst"
export const DOCUMENT_BUCKET = "seller-verification-documents"
export const DOCUMENT_LIMIT = 5 * 1024 * 1024
export const DOCUMENT_LABELS: Record<DocumentKind, string> = {
  pan: "PAN proof",
  address: "Business-address proof",
  gst: "GST certificate",
}
export const BUSINESS_TYPES = [
  "Sole proprietorship",
  "Partnership",
  "LLP",
  "Private limited company",
  "Public limited company",
  "Other",
]
export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
]

export interface VerificationDetails {
  businessName: string
  businessType: string
  ownerName: string
  email: string
  phone: string
  address: string
  addressLine2: string
  city: string
  state: string
  pinCode: string
  pan: string
  gstRegistered: boolean
  gstin: string
  exemptionReason: string
  exemptionDeclared: boolean
}
export const emptyVerificationDetails: VerificationDetails = {
  businessName: "",
  businessType: "",
  ownerName: "",
  email: "",
  phone: "",
  address: "",
  addressLine2: "",
  city: "",
  state: "",
  pinCode: "",
  pan: "",
  gstRegistered: true,
  gstin: "",
  exemptionReason: "",
  exemptionDeclared: false,
}

export interface VerificationApplication {
  id: string
  seller_id: string
  revision: number
  status: ApplicationStatus
  details: VerificationDetails
  submitted_at: string | null
  reviewed_at: string | null
  reviewed_by: string | null
  rejection_reason: string | null
  created_at: string
}
export interface VerificationDocument {
  id: string
  application_id: string
  kind: DocumentKind
  storage_path: string
  filename: string
  mime_type: string
  size_bytes: number
}

// Drafts may be incomplete, but accept only known fields and bounded input.
export const verificationDraftSchema = z.object({
  businessName: z.string().trim().max(200),
  businessType: z.string().max(100),
  ownerName: z.string().trim().max(200),
  email: z.string().trim().max(254),
  phone: z.string().trim().max(40),
  address: z.string().trim().max(500),
  addressLine2: z.string().trim().max(500),
  city: z.string().trim().max(100),
  state: z.string().max(100),
  pinCode: z.string().trim().max(6),
  pan: z.string().trim().toUpperCase().max(10),
  gstRegistered: z.boolean(),
  gstin: z.string().trim().toUpperCase().max(15),
  exemptionReason: z.string().trim().max(1000),
  exemptionDeclared: z.boolean(),
})

export function verificationPath(status: VerificationStatus): string {
  return status === "verified"
    ? "/seller"
    : status === "pending"
      ? "/seller/verification/pending"
      : status === "rejected"
        ? "/seller/verification/rejected"
        : "/seller/verification"
}

export async function validateVerificationDocument(
  file: File
): Promise<string | null> {
  if (file.size <= 0 || file.size > DOCUMENT_LIMIT)
    return "Choose a document up to 5 MB."
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const pdf = String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-"
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((b, i) => bytes[i] === b)
  if (
    (file.type === "application/pdf" && pdf) ||
    (file.type === "image/jpeg" && jpeg) ||
    (file.type === "image/png" && png)
  )
    return null
  return "Choose a valid PDF, JPEG, or PNG document."
}
