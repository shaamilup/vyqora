import { AdminProfileForm } from "@/components/admin/admin-profile-form"
import { AccountSecurityCard } from "@/components/shared/account-security-card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent } from "@/components/ui/card"
import { requireRole } from "@/lib/auth"

export const dynamic = "force-dynamic"

export default async function AdminProfilePage() {
  const session = await requireRole(["admin"])

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div className="flex items-center gap-3">
            <Avatar className="size-12">
              <AvatarImage
                src={session.profile.avatar_url ?? undefined}
                alt={session.profile.name}
              />
              <AvatarFallback>
                {session.profile.name.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold">{session.profile.name}</h1>
                <Badge>Platform Owner</Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {session.profile.email}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminProfileForm profile={session.profile} />
        <AccountSecurityCard />
      </div>
    </div>
  )
}
