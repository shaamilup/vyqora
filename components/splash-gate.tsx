"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowRight, Sparkles } from "lucide-react"

import { SupabaseSetupBanner } from "@/components/supabase-setup-banner"
import { ThemeToggle } from "@/components/theme-toggle"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { VyqoraLogo } from "@/components/vyqora-logo"

interface SplashGateProps {
  supabaseConfigured: boolean
}

const SPLASH_SESSION_KEY = "vyqora_intro_seen"

export function SplashGate({ supabaseConfigured }: SplashGateProps) {
  const [showSplash, setShowSplash] = React.useState(true)

  React.useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const alreadySeen =
      typeof window !== "undefined" &&
      window.sessionStorage.getItem(SPLASH_SESSION_KEY) === "1"

    const delayMs = prefersReduced || alreadySeen ? 0 : 2200
    const timer = window.setTimeout(() => {
      window.sessionStorage.setItem(SPLASH_SESSION_KEY, "1")
      setShowSplash(false)
    }, delayMs)

    return () => window.clearTimeout(timer)
  }, [])

  function skipSplash() {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(SPLASH_SESSION_KEY, "1")
    }
    setShowSplash(false)
  }

  function replaySplash() {
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(SPLASH_SESSION_KEY)
    }
    setShowSplash(true)
    window.setTimeout(() => {
      window.sessionStorage.setItem(SPLASH_SESSION_KEY, "1")
      setShowSplash(false)
    }, 2200)
  }

  if (showSplash) {
    return (
      <div className="vyqora-splash-bg relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-background px-6 text-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,color-mix(in_oklch,var(--primary)_14%,transparent),transparent_62%)]"
        />

        <div className="relative z-10 flex flex-col items-center gap-6">
          <div className="vyqora-splash-logo">
            <VyqoraLogo />
          </div>

          <div className="vyqora-splash-sweep h-1 w-44 rounded-full bg-gradient-to-r from-transparent via-primary to-transparent" />

          <p className="vyqora-splash-tagline text-xs font-semibold tracking-[0.24em] text-muted-foreground uppercase">
            SHOP. TRAIN. <span className="text-primary">EVOLVE.</span>
          </p>
        </div>

        <Button
          type="button"
          variant="ghost"
          onClick={skipSplash}
          className="absolute end-5 bottom-6 z-10 text-muted-foreground hover:text-foreground"
        >
          Skip intro
          <ArrowRight className="ms-1 size-3.5 rtl:rotate-180" />
        </Button>
      </div>
    )
  }

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <VyqoraLogo compact />
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={replaySplash}
            className="text-muted-foreground"
          >
            Replay intro
          </Button>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-8 px-4 py-12 sm:px-6 sm:py-20">
        {!supabaseConfigured ? <SupabaseSetupBanner /> : null}

        <section className="flex flex-col items-center gap-6 text-center">
          <p className="text-sm font-semibold tracking-widest text-primary uppercase">
            Welcome to VYQORA
          </p>
          <Badge
            variant="outline"
            className="border-primary/40 bg-primary/10 text-primary"
          >
            <Sparkles className="me-1.5 size-3" />
            Fitness Marketplace & Wellness Companion
          </Badge>
          <h1 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-5xl">
            One connected space to{" "}
            <span className="text-primary">Shop, Train, and Evolve.</span>
          </h1>
          <p className="max-w-xl text-sm text-muted-foreground sm:text-base">
            Discover fitness gear, build healthy daily habits, and find support
            for your wellness journey. Your next chapter starts here.
          </p>
          <Button asChild className="mt-2">
            <Link href="/login">
              Get Started
              <ArrowRight className="ms-2 size-4 rtl:rotate-180" />
            </Link>
          </Button>
        </section>
      </main>
    </div>
  )
}
