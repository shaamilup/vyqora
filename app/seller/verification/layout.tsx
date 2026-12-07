import Link from "next/link"
import { redirect } from "next/navigation"
import { signOutAction } from "@/app/actions/auth"
import { requireRole } from "@/lib/auth"
import { Button } from "@/components/ui/button"
import { VyqoraLogo } from "@/components/vyqora-logo"

export default async function VerificationLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireRole(["seller"])
  if (session.verificationStatus === "verified") redirect("/seller")
  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="border-b">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <VyqoraLogo compact />
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm break-all text-muted-foreground">
              {session.profile.email}
            </span>
            <Button asChild variant="ghost">
              <Link href="/seller/verification/support">Help & Support</Link>
            </Button>
            <form action={signOutAction}>
              <Button type="submit" variant="outline">
                Logout
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  )
}
