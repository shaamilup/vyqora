import Link from "next/link"
import { notFound } from "next/navigation"
import { requireRole } from "@/lib/auth"
import { loadSellerVerification } from "@/lib/supabase/verification"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { VerificationSummary } from "@/components/seller/verification-summary"
import { VerificationReview } from "@/components/admin/verification-review"

export default async function AdminSellerVerificationPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole(["admin"])
  const { id } = await params
  if (!/^[a-f0-9-]{36}$/i.test(id)) notFound()
  const supabase = await createSupabaseServerClient()
  const { data: seller } = await supabase!
    .from("seller_profiles")
    .select("shop_name")
    .eq("user_id", id)
    .maybeSingle()
  if (!seller) notFound()
  const data = await loadSellerVerification(id)
  return (
    <div className="space-y-6">
      <Button asChild variant="ghost">
        <Link href="/admin/sellers">Back to sellers</Link>
      </Button>
      <div>
        <h1 className="text-2xl font-bold">{seller.shop_name}: verification</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Review the business details and download private documents before
          making a decision. Submitted revisions are retained below.
        </p>
      </div>
      {data.error ? (
        <Alert variant="destructive">
          <AlertDescription>
            Verification records could not be loaded. Please refresh.
          </AlertDescription>
        </Alert>
      ) : !data.applications.length ? (
        <Card>
          <CardContent>
            This seller has not started a verification application.
          </CardContent>
        </Card>
      ) : (
        data.applications.map((application, index) => (
          <Card key={application.id}>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-3">
                Submission {application.revision}
                <Badge
                  variant={
                    application.status === "verified" ? "default" : "secondary"
                  }
                >
                  {application.status}
                </Badge>
              </CardTitle>
              <CardDescription>
                {application.submitted_at
                  ? `Submitted ${new Date(application.submitted_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`
                  : "Draft — not submitted for review"}
                {application.reviewed_at
                  ? ` · Reviewed ${new Date(application.reviewed_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`
                  : ""}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <VerificationSummary
                application={application}
                documents={data.documents}
              />
              {application.rejection_reason && (
                <p className="rounded-lg border border-destructive/40 p-4 whitespace-pre-wrap">
                  <strong>Rejection reason:</strong>{" "}
                  {application.rejection_reason}
                </p>
              )}
              {index === 0 && application.status === "pending" && (
                <VerificationReview applicationId={application.id} />
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  )
}
