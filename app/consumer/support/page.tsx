import { SupportForm } from "@/components/shared/support-form"
import { requireRole } from "@/lib/auth"

export default async function ConsumerSupportPage() {
  await requireRole(["consumer"])

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold tracking-tight">Help & Support</h1>
      <SupportForm />
    </div>
  )
}
