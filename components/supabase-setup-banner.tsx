import { AlertTriangle } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

export function SupabaseSetupBanner() {
  return (
    <Alert className="border-primary/40 bg-card text-start">
      <AlertTriangle className="size-4 text-primary" />
      <AlertTitle>Supabase configuration needed</AlertTitle>
      <AlertDescription className="text-xs text-muted-foreground">
        Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
        <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
        <code className="font-mono">.env.local</code> and run{" "}
        <code className="font-mono">
          supabase/migrations/001_initial_schema.sql
        </code>{" "}
        to enable authentication and live database persistence.
      </AlertDescription>
    </Alert>
  )
}
