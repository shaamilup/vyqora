import { ShieldAlert } from "lucide-react"

import { signOutAction } from "@/app/actions/auth"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { VyqoraLogo } from "@/components/vyqora-logo"

export default function SuspendedPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-background px-4">
      <div className="mb-6">
        <VyqoraLogo compact />
      </div>
      <Card className="w-full max-w-md border-destructive/40">
        <CardHeader>
          <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-destructive/15 text-destructive">
            <ShieldAlert className="size-5" />
          </div>
          <CardTitle>Account Suspended</CardTitle>
          <CardDescription>
            Your account access has been paused by a platform administrator.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          If you believe this is a mistake, contact VYQORA support to review
          your account status.
        </CardContent>
        <CardFooter>
          <form action={signOutAction} className="w-full">
            <Button type="submit" variant="outline">
              Sign out
            </Button>
          </form>
        </CardFooter>
      </Card>
    </div>
  )
}
