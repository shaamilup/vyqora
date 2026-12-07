import { AdminShell } from "@/components/shells/admin-shell"
import { requireRole } from "@/lib/auth"

export const dynamic = "force-dynamic"

export default async function AdminProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireRole(["admin"])

  return <AdminShell adminName={session.profile.name}>{children}</AdminShell>
}
