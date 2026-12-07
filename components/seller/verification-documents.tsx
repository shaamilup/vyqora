"use client"

import { useState } from "react"
import { toast } from "sonner"
import { getVerificationDocumentUrlAction } from "@/app/actions/seller-verification"
import { Button } from "@/components/ui/button"
import {
  DOCUMENT_LABELS,
  type VerificationDocument,
} from "@/lib/seller-verification"

export function VerificationDocuments({
  documents,
}: {
  documents: VerificationDocument[]
}) {
  const [busy, setBusy] = useState<string | null>(null)
  return (
    <div className="grid gap-3">
      {documents.map((document) => (
        <div
          key={document.id}
          className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
        >
          <div className="min-w-0">
            <p className="font-medium">{DOCUMENT_LABELS[document.kind]}</p>
            <p className="text-sm break-all text-muted-foreground">
              {document.filename}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={busy !== null}
            onClick={async () => {
              // Open synchronously so browser popup blockers do not swallow the download.
              const tab = window.open("about:blank", "_blank")
              if (tab) tab.opener = null
              setBusy(document.id)
              try {
                const result = await getVerificationDocumentUrlAction(
                  document.id
                )
                if (result.url) {
                  if (tab) tab.location.href = result.url
                  else window.location.assign(result.url)
                } else {
                  tab?.close()
                  toast.error(result.error ?? "Document unavailable.")
                }
              } catch {
                tab?.close()
                toast.error("Document could not be opened.")
              } finally {
                setBusy(null)
              }
            }}
          >
            {busy === document.id ? "Opening…" : "Download"}
          </Button>
        </div>
      ))}
    </div>
  )
}
