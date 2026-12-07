"use client"

import * as React from "react"
import Link from "next/link"
import {
  FileText,
  HelpCircle,
  Loader2,
  LogOut,
  Package,
  Settings,
  ShieldCheck,
} from "lucide-react"

import { signOutAction } from "@/app/actions/auth"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface AccountMenuProps {
  role: "consumer" | "seller"
  name: string
  email: string
  imageUrl?: string | null
}

export function AccountMenu({ role, name, email, imageUrl }: AccountMenuProps) {
  const [pending, startTransition] = React.useTransition()
  const initials =
    name
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "VQ"
  const profileHref = `/${role}/profile`

  function picture(className: string) {
    return (
      <Avatar className={className}>
        <AvatarImage src={imageUrl || undefined} alt={name} />
        <AvatarFallback className="bg-primary/15 font-semibold text-primary">
          {initials}
        </AvatarFallback>
      </Avatar>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="shrink-0 rounded-full"
          aria-label="Open account menu"
          disabled={pending}
        >
          {picture("border border-border")}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-72 max-w-[calc(100vw-2rem)]"
      >
        <DropdownMenuLabel className="p-3">
          <div className="flex items-center gap-3">
            {picture("size-12 shrink-0 border border-border")}
            <div className="min-w-0 space-y-1">
              <p
                className="truncate text-sm font-semibold text-foreground"
                title={name}
              >
                {name}
              </p>
              <p
                className="truncate text-xs font-normal text-muted-foreground"
                title={email}
              >
                {email}
              </p>
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          {role === "consumer" ? (
            <DropdownMenuItem asChild className="py-2.5">
              <Link href="/consumer/orders">
                <Package />
                My Orders
              </Link>
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem asChild className="py-2.5">
            <Link href={profileHref}>
              <Settings />
              Account Settings
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem asChild className="py-2.5">
            <Link href={`/${role}/support`}>
              <HelpCircle />
              Help & Support
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild className="py-2.5">
            <Link href="/terms">
              <FileText />
              Terms of Service
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild className="py-2.5">
            <Link href="/privacy">
              <ShieldCheck />
              Privacy Policy
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          disabled={pending}
          className="py-2.5"
          onSelect={(event) => {
            event.preventDefault()
            startTransition(async () => {
              await signOutAction()
            })
          }}
        >
          {pending ? <Loader2 className="animate-spin" /> : <LogOut />}
          {pending ? "Logging out..." : "Logout"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
