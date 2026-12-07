"use client"

import { useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  saveVerificationDraftAction,
  submitVerificationAction,
  uploadVerificationDocumentAction,
} from "@/app/actions/seller-verification"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { FormSelect } from "@/components/form-select"
import { PhoneInput } from "@/components/phone-input"
import { VerificationDocuments } from "@/components/seller/verification-documents"
import {
  BUSINESS_TYPES,
  INDIAN_STATES,
  DOCUMENT_LABELS,
  emptyVerificationDetails,
  type VerificationApplication,
  type VerificationDetails,
  type VerificationDocument,
  type DocumentKind,
} from "@/lib/seller-verification"

export function VerificationOnboarding({
  application,
  documents,
  ownerName,
  email,
  phone,
}: {
  application: VerificationApplication | null
  documents: VerificationDocument[]
  ownerName: string
  email: string
  phone: string
}) {
  const router = useRouter()
  const [details, setDetails] = useState<VerificationDetails>({
    ...emptyVerificationDetails,
    ownerName,
    email,
    phone,
    ...application?.details,
  })
  const [applicationId, setApplicationId] = useState(
    application?.status === "draft" ? application.id : null
  )
  const [step, setStep] = useState(0)
  const [error, setError] = useState("")
  const [busy, startTransition] = useTransition()
  const form = useRef<HTMLFormElement>(null)
  const currentDocuments = documents.filter(
    (doc) => doc.application_id === (applicationId ?? application?.id)
  )
  const [uploaded, setUploaded] = useState<
    Partial<Record<DocumentKind, string>>
  >({})
  const kinds: DocumentKind[] = details.gstRegistered
    ? ["pan", "address", "gst"]
    : ["pan", "address"]
  const update = <K extends keyof VerificationDetails>(
    key: K,
    value: VerificationDetails[K]
  ) => setDetails((current) => ({ ...current, [key]: value }))

  async function save() {
    const result = await saveVerificationDraftAction(details)
    if (result.error || !result.id) {
      setError(result.error ?? "Draft could not be saved.")
      return null
    }
    setApplicationId(result.id)
    return result.id
  }
  function run(task: () => Promise<void>) {
    setError("")
    startTransition(async () => {
      try {
        await task()
      } catch {
        setError(
          "Something went wrong. Your saved draft is safe; please try again."
        )
      }
    })
  }
  function textField(
    key: keyof VerificationDetails,
    label: string,
    options: { type?: string; required?: boolean; maxLength?: number } = {}
  ) {
    return (
      <div className="grid min-w-0 content-start gap-2" key={key}>
        <Label htmlFor={`verification-${key}`}>
          {label}
          {options.required === false ? " (optional)" : " *"}
        </Label>
        <Input
          id={`verification-${key}`}
          type={options.type ?? "text"}
          value={String(details[key])}
          required={options.required !== false}
          maxLength={options.maxLength ?? 200}
          disabled={busy}
          onChange={(e) => update(key, e.target.value)}
        />
      </div>
    )
  }
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Verify your seller account</h1>
        <p className="mt-2 text-muted-foreground">
          Complete verification to open your shop, manage listings, and fulfill
          orders. Your documents are private and reviewed by an administrator.
        </p>
      </div>
      <ol className="grid grid-cols-3 gap-2 text-sm">
        {["Business details", "Documents", "Review & submit"].map(
          (label, index) => (
            <li
              key={label}
              aria-current={step === index ? "step" : undefined}
              className={`rounded-lg border p-3 ${step === index ? "border-primary bg-primary/10 font-medium" : "text-muted-foreground"}`}
            >
              {index + 1}. {label}
            </li>
          )
        )}
      </ol>
      <Card>
        <CardHeader>
          <CardTitle>
            {
              [
                "Business details",
                "Tax details & documents",
                "Review your application",
              ][step]
            }
          </CardTitle>
          <CardDescription>
            Fields marked * are required. Save a draft at any time.
          </CardDescription>
        </CardHeader>
        <form
          ref={form}
          className="grid gap-5"
          onSubmit={(e) => e.preventDefault()}
        >
          <CardContent className="grid gap-5">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            {step === 0 && (
              <div className="grid gap-5 sm:grid-cols-2">
                {textField("businessName", "Legal business name")}
                <div className="grid gap-2">
                  <Label htmlFor="business-type">Business type *</Label>
                  <FormSelect
                    id="business-type"
                    required
                    disabled={busy}
                    value={details.businessType}
                    onValueChange={(value) => update("businessType", value)}
                    options={[
                      { value: "", label: "Select business type" },
                      ...BUSINESS_TYPES.map((value) => ({
                        value,
                        label: value,
                      })),
                    ]}
                  />
                </div>
                {textField("ownerName", "Owner / authorized representative")}
                {textField("email", "Business email", {
                  type: "email",
                  maxLength: 254,
                })}
                <div className="grid gap-2">
                  <Label htmlFor="business-phone">Indian phone number *</Label>
                  <PhoneInput
                    id="business-phone"
                    required
                    disabled={busy}
                    value={details.phone}
                    onChange={(e) => update("phone", e.target.value)}
                    onBlur={(e) => update("phone", e.target.value)}
                  />
                </div>
                {textField("address", "Address line 1", { maxLength: 500 })}
                {textField("addressLine2", "Address line 2", {
                  required: false,
                  maxLength: 500,
                })}
                {textField("city", "City", { maxLength: 100 })}
                <div className="grid gap-2">
                  <Label htmlFor="business-state">
                    State / Union Territory *
                  </Label>
                  <FormSelect
                    id="business-state"
                    className="max-w-full"
                    required
                    disabled={busy}
                    value={details.state}
                    onValueChange={(value) => update("state", value)}
                    options={[
                      { value: "", label: "Select state / UT" },
                      ...INDIAN_STATES.map((value) => ({
                        value,
                        label: value,
                      })),
                    ]}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="business-pin">PIN code *</Label>
                  <Input
                    id="business-pin"
                    required
                    inputMode="numeric"
                    pattern="[1-9][0-9]{5}"
                    maxLength={6}
                    value={details.pinCode}
                    disabled={busy}
                    onChange={(e) => update("pinCode", e.target.value)}
                  />
                </div>
              </div>
            )}
            {step === 1 && (
              <>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label htmlFor="business-pan">PAN number *</Label>
                    <Input
                      id="business-pan"
                      required
                      maxLength={10}
                      pattern="[A-Z]{5}[0-9]{4}[A-Z]"
                      placeholder="ABCDE1234F"
                      value={details.pan}
                      disabled={busy}
                      onChange={(e) =>
                        update("pan", e.target.value.toUpperCase())
                      }
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="gst-status">GST registration *</Label>
                    <FormSelect
                      id="gst-status"
                      disabled={busy}
                      value={details.gstRegistered ? "registered" : "exempt"}
                      onValueChange={(value) =>
                        update("gstRegistered", value === "registered")
                      }
                      options={[
                        { value: "registered", label: "GST registered" },
                        {
                          value: "exempt",
                          label: "Not registered — declare exemption",
                        },
                      ]}
                    />
                  </div>
                </div>
                {details.gstRegistered ? (
                  textField("gstin", "GSTIN", { maxLength: 15 })
                ) : (
                  <>
                    <div className="grid gap-2">
                      <Label htmlFor="exemption-reason">
                        Reason for GST exemption *
                      </Label>
                      <Textarea
                        id="exemption-reason"
                        value={details.exemptionReason}
                        required
                        minLength={10}
                        maxLength={1000}
                        disabled={busy}
                        onChange={(e) =>
                          update("exemptionReason", e.target.value)
                        }
                      />
                    </div>
                    <div className="flex items-start gap-3">
                      <Checkbox
                        id="exemption-declaration"
                        checked={details.exemptionDeclared}
                        disabled={busy}
                        onCheckedChange={(checked) =>
                          update("exemptionDeclared", checked === true)
                        }
                      />
                      <Label
                        htmlFor="exemption-declaration"
                        className="text-sm leading-relaxed"
                      >
                        I declare that my business is not GST-registered and the
                        exemption information provided is accurate. *
                      </Label>
                    </div>
                  </>
                )}
                <p className="text-sm text-muted-foreground">
                  Upload PDF, JPEG, or PNG files, up to 5 MB each. Files upload
                  individually. You may replace documents until you submit.
                </p>
                {kinds.map((kind) => (
                  <div
                    key={kind}
                    className="grid min-w-0 gap-2 rounded-lg border p-4"
                  >
                    <Label htmlFor={`doc-${kind}`}>
                      {DOCUMENT_LABELS[kind]} *
                    </Label>
                    <Input
                      id={`doc-${kind}`}
                      type="file"
                      accept="application/pdf,image/jpeg,image/png"
                      disabled={busy}
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        const input = e.target
                        run(async () => {
                          const id = await save()
                          if (!id) {
                            input.value = ""
                            return
                          }
                          const data = new FormData()
                          data.set("applicationId", id)
                          data.set("kind", kind)
                          data.set("file", file)
                          const result =
                            await uploadVerificationDocumentAction(data)
                          if (result.error) {
                            setError(result.error)
                            input.value = ""
                            return
                          }
                          setUploaded((current) => ({
                            ...current,
                            [kind]: file.name,
                          }))
                          toast.success(`${DOCUMENT_LABELS[kind]} uploaded`)
                          router.refresh()
                        })
                      }}
                    />
                    <p className="text-sm break-all text-muted-foreground">
                      {uploaded[kind] ??
                        currentDocuments.find((doc) => doc.kind === kind)
                          ?.filename ??
                        "No document uploaded"}
                    </p>
                  </div>
                ))}
              </>
            )}
            {step === 2 && (
              <>
                <dl className="grid gap-4 sm:grid-cols-2">
                  {Object.entries(details)
                    .filter(
                      ([key]) =>
                        !["gstRegistered", "exemptionDeclared"].includes(key) &&
                        !(details.gstRegistered
                          ? key === "exemptionReason"
                          : key === "gstin")
                    )
                    .map(([key, value]) => (
                      <div key={key} className="min-w-0">
                        <dt className="text-sm text-muted-foreground">
                          {key
                            .replace(/([A-Z])/g, " $1")
                            .replace(/^./, (s) => s.toUpperCase())}
                        </dt>
                        <dd className="font-medium break-words">
                          {String(value) || "—"}
                        </dd>
                      </div>
                    ))}
                </dl>
                <p className="text-sm">
                  GST status:{" "}
                  {details.gstRegistered
                    ? "Registered"
                    : "Not registered — exemption declared"}
                </p>
                <div className="space-y-2">
                  {kinds.map((kind) => (
                    <p key={kind} className="text-sm break-all">
                      <strong>{DOCUMENT_LABELS[kind]}:</strong>{" "}
                      {uploaded[kind] ??
                        currentDocuments.find((doc) => doc.kind === kind)
                          ?.filename ??
                        "Missing"}
                    </p>
                  ))}
                </div>
                <VerificationDocuments
                  documents={currentDocuments.filter((doc) =>
                    kinds.includes(doc.kind)
                  )}
                />
                <p className="rounded-lg bg-muted p-4 text-sm">
                  Submitting locks this application while it is reviewed. You
                  can correct and resubmit if the administrator requests
                  changes.
                </p>
              </>
            )}
          </CardContent>
          <CardFooter className="flex flex-wrap gap-3">
            {step > 0 && (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setStep(step - 1)}
              >
                Back
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  if (await save()) toast.success("Draft saved")
                })
              }
            >
              Save draft
            </Button>
            <Button
              type="button"
              disabled={busy}
              onClick={() => {
                if (!form.current?.reportValidity()) return
                if (step === 0 && (!details.businessType || !details.state)) {
                  setError(
                    "Select your business type and state / Union Territory."
                  )
                  return
                }
                if (step === 1) {
                  if (!details.businessType || !details.state) {
                    setError("Complete the business details first.")
                    setStep(0)
                    return
                  }
                  if (!details.gstRegistered && !details.exemptionDeclared) {
                    setError("Accept the GST exemption declaration.")
                    return
                  }
                  if (
                    kinds.some(
                      (kind) =>
                        !uploaded[kind] &&
                        !currentDocuments.some((doc) => doc.kind === kind)
                    )
                  ) {
                    setError("Upload all required documents before continuing.")
                    return
                  }
                }
                run(async () => {
                  const id = await save()
                  if (!id) return
                  if (step < 2) setStep(step + 1)
                  else {
                    const result = await submitVerificationAction(id)
                    if (result.error) setError(result.error)
                    else {
                      router.replace("/seller/verification/pending")
                      router.refresh()
                    }
                  }
                })
              }}
            >
              {busy
                ? "Saving…"
                : step === 2
                  ? "Submit for verification"
                  : "Continue"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
