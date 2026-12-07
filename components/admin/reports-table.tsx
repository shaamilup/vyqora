"use client"

import * as React from "react"
import { Flag } from "lucide-react"
import { toast } from "sonner"

import { updateReportStatusAction } from "@/app/actions/admin"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { ReportRecord, ReportStatus } from "@/lib/types/database"

const REPORT_STATUSES: ReportStatus[] = [
  "open",
  "in_review",
  "resolved",
  "dismissed",
]

export function ReportsTable({ reports }: { reports: ReportRecord[] }) {
  const [busyId, setBusyId] = React.useState<string | null>(null)

  if (reports.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
          <Flag className="size-9 text-muted-foreground" />
          <p className="font-medium">No reports or support tickets</p>
          <p className="text-xs text-muted-foreground">
            Flagged listings and user support requests will show here.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid gap-3">
      {reports.map((report) => (
        <Card key={report.id}>
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2 pb-2">
            <div>
              <CardTitle className="text-base">{report.subject}</CardTitle>
              <CardDescription>
                Type: {report.target_type} •{" "}
                {new Date(report.created_at).toLocaleString()}
              </CardDescription>
            </div>
            <Badge
              variant={
                report.status === "open"
                  ? "destructive"
                  : report.status === "resolved"
                    ? "default"
                    : "secondary"
              }
              className="capitalize"
            >
              {report.status.replace("_", " ")}
            </Badge>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-muted-foreground">
              {report.details}
            </p>
            <div className="flex shrink-0 flex-wrap gap-1.5">
              {REPORT_STATUSES.map((st) => (
                <Button
                  key={st}
                  type="button"
                  variant={report.status === st ? "default" : "outline"}
                  disabled={busyId === report.id || report.status === st}
                  onClick={async () => {
                    setBusyId(report.id)
                    const res = await updateReportStatusAction(report.id, st)
                    setBusyId(null)
                    if (res?.error) toast.error(res.error)
                    else toast.success(`Report marked ${st}`)
                  }}
                >
                  {st.replace("_", " ")}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
