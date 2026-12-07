"use client"

import * as React from "react"
import { Flag, Loader2 } from "lucide-react"

import { submitReportAction, type ActionFeedback } from "@/app/actions/account"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

export function ReportListingDialog({
  productId,
  productName,
}: {
  productId: string
  productName: string
}) {
  const [state, action, pending] = React.useActionState<
    ActionFeedback | undefined,
    FormData
  >(submitReportAction, undefined)

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="ghost">
          <Flag className="me-1.5 size-3.5" />
          Report listing
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Report Listing</DialogTitle>
          <DialogDescription>
            Flag inaccurate info or policy concerns for &ldquo;{productName}
            &rdquo;.
          </DialogDescription>
        </DialogHeader>
        <form action={action} className="grid gap-3">
          <input type="hidden" name="targetType" value="product" />
          <input type="hidden" name="targetId" value={productId} />

          {state?.error ? (
            <Alert variant="destructive">
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          ) : null}
          {state?.success ? (
            <Alert className="border-primary/40 bg-primary/10">
              <AlertDescription>{state.success}</AlertDescription>
            </Alert>
          ) : null}

          <div className="grid gap-1.5">
            <Label htmlFor="report-subject">Reason</Label>
            <Input
              id="report-subject"
              name="subject"
              placeholder="Misleading description or unsafe claim"
              required
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="report-details">Details</Label>
            <Textarea
              id="report-details"
              name="details"
              rows={3}
              placeholder="Explain what needs review..."
              required
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? (
                <>
                  <Loader2 className="me-1.5 size-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit Report"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
