import { cn } from "@/lib/utils"

interface VyqoraLogoProps {
  className?: string
  showTagline?: boolean
  compact?: boolean
}

export function VyqoraLogo({
  className,
  showTagline = false,
  compact = false,
}: VyqoraLogoProps) {
  return (
    <div className={cn("inline-flex flex-col items-center gap-2", className)}>
      <div className="inline-flex items-center gap-2.5">
        <svg
          viewBox="0 0 120 88"
          aria-hidden="true"
          className={cn(
            "shrink-0",
            compact ? "h-8 w-11" : "h-16 w-22 sm:h-20 sm:w-28"
          )}
        >
          {/* Barbell bar & weight plates */}
          <rect
            x="16"
            y="41"
            width="88"
            height="5"
            rx="2.5"
            className="fill-muted-foreground/35"
          />
          <rect
            x="8"
            y="28"
            width="7"
            height="31"
            rx="3"
            className="fill-muted-foreground/45"
          />
          <rect
            x="17"
            y="33"
            width="5"
            height="21"
            rx="2.5"
            className="fill-muted-foreground/35"
          />
          <rect
            x="105"
            y="28"
            width="7"
            height="31"
            rx="3"
            className="fill-muted-foreground/45"
          />
          <rect
            x="98"
            y="33"
            width="5"
            height="21"
            rx="2.5"
            className="fill-muted-foreground/35"
          />

          {/* Left V arm */}
          <path d="M27 16H46L59 53L50 68L27 16Z" className="fill-foreground" />

          {/* Flexed athlete silhouette inside the V */}
          <circle cx="57" cy="24" r="5" className="fill-foreground/85" />
          <path
            d="M49 36C51 31 56 30 61 32L66 25C68 22 72 23 73 26C74 29 70 35 64 39L60 52H52L49 36Z"
            className="fill-foreground/85"
          />

          {/* Neon-lime dynamic right V & swoosh */}
          <path
            d="M52 67L77 16H94L63 72C60 76 54 75 52 67Z"
            className="fill-primary"
          />
          <path
            d="M36 69C54 66 76 47 98 14C86 43 65 68 38 74C34 75 33 70 36 69Z"
            className="fill-primary"
          />
        </svg>

        <span
          className={cn(
            "font-extrabold tracking-[0.16em] text-foreground select-none",
            compact ? "text-lg" : "text-3xl sm:text-4xl"
          )}
        >
          VY<span className="text-primary">Q</span>ORA
        </span>
      </div>

      {showTagline ? (
        <div className="flex items-center gap-3 text-xs font-semibold tracking-[0.24em] text-muted-foreground uppercase">
          <span className="h-px w-6 bg-primary/70" />
          <span>
            SHOP. TRAIN. <span className="text-primary">EVOLVE.</span>
          </span>
          <span className="h-px w-6 bg-primary/70" />
        </div>
      ) : null}
    </div>
  )
}
