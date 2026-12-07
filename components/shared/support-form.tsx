"use client"

import * as React from "react"
import { HelpCircle, Loader2 } from "lucide-react"

import { submitReportAction, type ActionFeedback } from "@/app/actions/account"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

export function SupportForm() {
  const [state, action, pending] = React.useActionState<
    ActionFeedback | undefined,
    FormData
  >(submitReportAction, undefined)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <HelpCircle className="size-4 text-primary" />
          Help & Support
        </CardTitle>
        <CardDescription>
          Send a question, order inquiry, or feedback directly to the VYQORA
          platform team.
        </CardDescription>
      </CardHeader>
      <form action={action}>
        <input type="hidden" name="targetType" value="support" />
        <CardContent className="grid gap-3">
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
            <Label htmlFor="support-subject">Subject</Label>
            <Input
              id="support-subject"
              name="subject"
              placeholder="Order question or account help"
              required
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="support-details">Details</Label>
            <Textarea
              id="support-details"
              name="details"
              rows={3}
              placeholder="Describe how we can help..."
              required
            />
          </div>
        </CardContent>
        <CardFooter className="pt-4">
          <Button type="submit" variant="outline" disabled={pending}>
            {pending ? (
              <>
                <Loader2 className="me-1.5 size-3.5 animate-spin" />
                Sending...
              </>
            ) : (
              "Submit Support Request"
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
