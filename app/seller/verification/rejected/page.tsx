import Link from "next/link"
import { redirect } from "next/navigation"
import { requireRole } from "@/lib/auth"
import { verificationPath } from "@/lib/seller-verification"
import { loadSellerVerification } from "@/lib/supabase/verification"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { RefreshVerificationButton } from "@/components/seller/refresh-verification-button"
import { VerificationSummary } from "@/components/seller/verification-summary"

export default async function RejectedVerificationPage() {
  const session = await requireRole(["seller"])
  if (session.verificationStatus !== "rejected")
    redirect(verificationPath(session.verificationStatus))
  const data = await loadSellerVerification(session.userId)
  const application = data.applications.find((app) => app.status === "rejected")
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Verification needs correction</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p>
            Your application was rejected. Correct the details or documents
            below and submit again for review.
          </p>
          <p className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 whitespace-pre-wrap">
            {application?.rejection_reason ??
              "The review details could not be loaded. Please refresh or contact support."}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/seller/verification">Edit and Resubmit</Link>
            </Button>
            <RefreshVerificationButton />
          </div>
        </CardContent>
      </Card>
      {application && (
        <Card>
          <CardHeader>
            <CardTitle>Rejected submission</CardTitle>
          </CardHeader>
          <CardContent>
            <VerificationSummary
              application={application}
              documents={data.documents}
            />
          </CardContent>
        </Card>
      )}
    </div>
  )
}
