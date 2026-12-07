"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Box,
  ClipboardList,
  Flag,
  FolderTree,
  LayoutDashboard,
  Menu,
  ShieldCheck,
  Store,
  UserCog,
  Users,
} from "lucide-react"

import { ThemeToggle } from "@/components/theme-toggle"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { VyqoraLogo } from "@/components/vyqora-logo"
import { cn } from "@/lib/utils"

interface AdminShellProps {
  children: React.ReactNode
  adminName: string
}

const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/users", label: "Users", icon: Users, exact: false },
  { href: "/admin/sellers", label: "Sellers", icon: Store, exact: false },
  { href: "/admin/products", label: "Listings", icon: Box, exact: false },
  {
    href: "/admin/categories",
    label: "Categories",
    icon: FolderTree,
    exact: false,
  },
  { href: "/admin/orders", label: "Orders", icon: ClipboardList, exact: false },
  { href: "/admin/reports", label: "Reports", icon: Flag, exact: false },
  { href: "/admin/profile", label: "Profile", icon: UserCog, exact: false },
]

function AdminNavList({
  pathname,
  onNavigate,
}: {
  pathname: string
  onNavigate?: () => void
}) {
  function isActive(href: string, exact: boolean) {
    if (exact) return pathname === href
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  return (
    <nav aria-label="Admin navigation" className="grid gap-1">
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon
        const active = isActive(item.href, item.exact)
        return (
          <Button
            key={item.href}
            asChild
            variant={active ? "secondary" : "ghost"}
            className={cn(
              "justify-start",
              active && "font-semibold text-primary"
            )}
            onClick={onNavigate}
          >
            <Link href={item.href}>
              <Icon className="me-2 size-4" />
              {item.label}
            </Link>
          </Button>
        )
      })}
    </nav>
  )
}

export function AdminShell({ children, adminName }: AdminShellProps) {
  const pathname = usePathname()
  const [open, setOpen] = React.useState(false)

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="md:hidden"
                  aria-label="Open admin menu"
                >
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-4">
                <SheetHeader className="mb-4 text-start">
                  <SheetTitle>
                    <VyqoraLogo compact />
                  </SheetTitle>
                </SheetHeader>
                <AdminNavList
                  pathname={pathname}
                  onNavigate={() => setOpen(false)}
                />
              </SheetContent>
            </Sheet>

            <Link href="/admin" className="shrink-0">
              <VyqoraLogo compact />
            </Link>
            <Badge variant="outline" className="gap-1 border-primary/40">
              <ShieldCheck className="size-3 text-primary" />
              Admin
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-muted-foreground sm:inline">
              {adminName}
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        <aside className="hidden w-60 shrink-0 border-e border-border bg-sidebar p-4 md:block">
          <AdminNavList pathname={pathname} />
        </aside>
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  )
}
