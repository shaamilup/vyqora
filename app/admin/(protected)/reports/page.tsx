import { ReportsTable } from "@/components/admin/reports-table"
import { requireRole } from "@/lib/auth"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { ReportRecord } from "@/lib/types/database"

export const dynamic = "force-dynamic"

export default async function AdminReportsPage() {
  await requireRole(["admin"])
  const supabase = await createSupabaseServerClient()

  let reports: ReportRecord[] = []
  if (supabase) {
    const { data } = await supabase
      .from("reports")
      .select("*")
      .order("created_at", { ascending: false })
    reports = (data as ReportRecord[] | null) ?? []
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Reports & Feedback
        </h1>
        <p className="text-sm text-muted-foreground">
          Review flagged listings, user reports, and support requests.
        </p>
      </div>
      <ReportsTable reports={reports} />
    </div>
  )
}
