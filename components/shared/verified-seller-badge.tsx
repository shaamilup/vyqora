"use client"

import { BadgeCheck } from "lucide-react"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

export function VerifiedSellerBadge() {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          tabIndex={0}
          aria-label="Verified Seller"
          className="inline-flex shrink-0 items-center rounded-sm text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <BadgeCheck className="size-5" aria-hidden="true" />
        </span>
      </TooltipTrigger>
      <TooltipContent>Verified Seller</TooltipContent>
    </Tooltip>
  )
}
