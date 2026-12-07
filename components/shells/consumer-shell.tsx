"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Bot, HeartPulse, Home, ShoppingBag, ShoppingCart } from "lucide-react"

import { ThemeToggle } from "@/components/theme-toggle"
import { AccountMenu } from "@/components/shared/account-menu"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { VyqoraLogo } from "@/components/vyqora-logo"
import { cn } from "@/lib/utils"

interface ConsumerShellProps {
  children: React.ReactNode
  cartCount: number
  userName: string
  email: string
  imageUrl: string | null
}

const NAV_ITEMS = [
  { href: "/consumer", label: "Home", icon: Home, exact: true },
  { href: "/consumer/shop", label: "Shop", icon: ShoppingBag, exact: false },
  {
    href: "/consumer/chat",
    label: "AI Chat",
    icon: Bot,
    exact: false,
  },
  {
    href: "/consumer/wellness",
    label: "Wellness",
    icon: HeartPulse,
    exact: false,
  },
]

export function ConsumerShell({
  children,
  cartCount,
  userName,
  email,
  imageUrl,
}: ConsumerShellProps) {
  const pathname = usePathname()

  function isActive(href: string, exact: boolean) {
    if (exact) return pathname === href
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/consumer" className="shrink-0">
            <VyqoraLogo compact />
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const active = isActive(item.href, item.exact)
              return (
                <Button
                  key={item.href}
                  asChild
                  variant={active ? "secondary" : "ghost"}
                  className={cn(active && "text-primary")}
                >
                  <Link href={item.href}>
                    <Icon className="me-1.5 size-4" />
                    {item.label}
                  </Link>
                </Button>
              )
            })}
          </nav>

          <div className="flex items-center gap-1.5">
            <Button asChild variant="ghost" size="icon" className="relative">
              <Link href="/consumer/cart" aria-label="Shopping Cart">
                <ShoppingCart className="size-4" />
                {cartCount > 0 ? (
                  <Badge className="absolute -end-1 -top-1 flex size-4 items-center justify-center rounded-full p-0 text-[10px]">
                    {cartCount}
                  </Badge>
                ) : null}
              </Link>
            </Button>
            <ThemeToggle />
            <AccountMenu
              role="consumer"
              name={userName}
              email={email}
              imageUrl={imageUrl}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 sm:px-6 md:pb-10">
        {children}
      </main>

      <nav
        aria-label="Consumer navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = isActive(item.href, item.exact)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors",
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="size-4" />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
