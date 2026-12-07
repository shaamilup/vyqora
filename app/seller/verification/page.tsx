import { redirect } from "next/navigation"
import { requireRole } from "@/lib/auth"
import { loadSellerVerification } from "@/lib/supabase/verification"
import { VerificationOnboarding } from "@/components/seller/verification-onboarding"
import { Alert, AlertDescription } from "@/components/ui/alert"

export default async function SellerVerificationPage() {
  const session = await requireRole(["seller"])
  if (session.verificationStatus === "pending")
    redirect("/seller/verification/pending")
  const data = await loadSellerVerification(session.userId)
  if (data.error)
    return (
      <Alert variant="destructive">
        <AlertDescription>
          Verification is temporarily unavailable. Please try again or contact
          support.
        </AlertDescription>
      </Alert>
    )
  return (
    <VerificationOnboarding
      application={data.applications[0] ?? null}
      documents={data.documents}
      ownerName={session.profile.name}
      email={session.profile.email}
      phone={session.profile.phone ?? ""}
    />
  )
}
