import { redirect } from "next/navigation"
import { Clock3 } from "lucide-react"
import { requireRole } from "@/lib/auth"
import { verificationPath } from "@/lib/seller-verification"
import { loadSellerVerification } from "@/lib/supabase/verification"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"
import { VerificationSummary } from "@/components/seller/verification-summary"
import { RefreshVerificationButton } from "@/components/seller/refresh-verification-button"

export default async function PendingVerificationPage() {
  const session = await requireRole(["seller"])
  if (session.verificationStatus !== "pending")
    redirect(verificationPath(session.verificationStatus))
  const data = await loadSellerVerification(session.userId)
  const application = data.applications[0]
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock3 className="size-5 text-primary" />
            Verification pending
          </CardTitle>
          <CardDescription>
            Your application is with our administrators. Your shop will become
            available after approval. Submitted details and documents are locked
            during review.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RefreshVerificationButton />
        </CardContent>
      </Card>
      {application && (
        <Card>
          <CardHeader>
            <CardTitle>Submitted application</CardTitle>
          </CardHeader>
          <CardContent>
            <VerificationSummary
              application={application}
              documents={data.documents}
            />
          </CardContent>
        </Card>
      )}
      {data.error && (
        <p role="alert">
          Your submitted details could not be loaded. Please refresh or contact
          support.
        </p>
      )}
    </div>
  )
}
