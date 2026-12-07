import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { VyqoraLogo } from "@/components/vyqora-logo"

export default function LegalLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" aria-label="VYQORA home">
            <VyqoraLogo compact />
          </Link>
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <Button asChild variant="ghost">
          <Link href="/">
            <ArrowLeft className="size-4 rtl:rotate-180" />
            Back to VYQORA
          </Link>
        </Button>
        {children}
      </main>
      <footer className="border-t border-border">
        <nav
          aria-label="Policy navigation"
          className="mx-auto flex max-w-4xl flex-wrap gap-6 px-4 py-6 text-sm text-muted-foreground sm:px-6"
        >
          <Link href="/terms" className="hover:text-foreground hover:underline">
            Terms of Service
          </Link>
          <Link
            href="/privacy"
            className="hover:text-foreground hover:underline"
          >
            Privacy Policy
          </Link>
        </nav>
      </footer>
    </div>
  )
}
