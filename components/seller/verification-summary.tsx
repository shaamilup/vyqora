import { formatIndianPhone } from "@/lib/phone"
import type {
  VerificationApplication,
  VerificationDocument,
} from "@/lib/seller-verification"
import { VerificationDocuments } from "@/components/seller/verification-documents"

export function VerificationSummary({
  application,
  documents,
}: {
  application: VerificationApplication
  documents: VerificationDocument[]
}) {
  const d = application.details
  const fields = [
    ["Legal business name", d.businessName],
    ["Business type", d.businessType],
    ["Owner / representative", d.ownerName],
    ["Email", d.email],
    ["Phone", formatIndianPhone(d.phone)],
    [
      "Business address",
      [d.address, d.addressLine2, d.city, d.state, d.pinCode]
        .filter(Boolean)
        .join(", "),
    ],
    ["PAN", d.pan],
    [
      "GST registration",
      d.gstRegistered ? "Registered" : "Not registered — exemption declared",
    ],
    ...(d.gstRegistered
      ? [["GSTIN", d.gstin]]
      : [["Exemption reason", d.exemptionReason]]),
  ]
  return (
    <div className="grid gap-5">
      <dl className="grid gap-4 sm:grid-cols-2">
        {fields.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="font-medium break-words">{value || "—"}</dd>
          </div>
        ))}
      </dl>
      <VerificationDocuments
        documents={documents.filter(
          (doc) => doc.application_id === application.id
        )}
      />
    </div>
  )
}
