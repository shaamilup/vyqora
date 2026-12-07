import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { SupabaseSetupBanner } from "@/components/supabase-setup-banner"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { VyqoraLogo } from "@/components/vyqora-logo"

interface AuthShellProps {
  children: React.ReactNode
  supabaseConfigured: boolean
}

export function AuthShell({ children, supabaseConfigured }: AuthShellProps) {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <Button asChild variant="ghost">
          <Link href="/">
            <ArrowLeft className="me-1.5 size-4 rtl:rotate-180" />
            Welcome
          </Link>
        </Button>
        <ThemeToggle />
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center gap-8 px-4 py-8 sm:gap-10 sm:px-6 sm:py-12">
        <div className="flex min-w-0 justify-center">
          <VyqoraLogo
            showTagline
            className="max-w-full [&>div:first-child]:gap-2 [&>div:first-child>span]:text-2xl sm:[&>div:first-child>span]:text-4xl [&>div:first-child>svg]:h-12 [&>div:first-child>svg]:w-16 sm:[&>div:first-child>svg]:h-20 sm:[&>div:first-child>svg]:w-28"
          />
        </div>
        {!supabaseConfigured ? <SupabaseSetupBanner /> : null}
        {children}
      </main>
    </div>
  )
}
