"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { reviewVerificationAction } from "@/app/actions/seller-verification"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"

export function VerificationReview({
  applicationId,
}: {
  applicationId: string
}) {
  const [reason, setReason] = useState("")
  const [error, setError] = useState("")
  const [pending, startTransition] = useTransition()
  const router = useRouter()
  function review(decision: "verified" | "rejected") {
    setError("")
    startTransition(async () => {
      try {
        const result = await reviewVerificationAction(
          applicationId,
          decision,
          reason
        )
        if (result.error) setError(result.error)
        else router.refresh()
      } catch {
        setError("The review could not be saved. Refresh and try again.")
      }
    })
  }
  return (
    <div className="grid gap-4 border-t pt-5">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="grid gap-2">
        <Label htmlFor="rejection-reason">
          Reason for rejection (required when rejecting)
        </Label>
        <Textarea
          id="rejection-reason"
          value={reason}
          disabled={pending}
          maxLength={2000}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Explain what the seller needs to correct, at least 10 characters."
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          disabled={pending}
          onClick={() => review("verified")}
        >
          Approve seller
        </Button>
        <Button
          type="button"
          variant="destructive"
          disabled={pending || reason.trim().length < 10}
          onClick={() => review("rejected")}
        >
          Reject application
        </Button>
      </div>
    </div>
  )
}
