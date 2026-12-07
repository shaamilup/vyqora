import { DeleteAccountCard } from "@/components/consumer/delete-account-card"
import { ConsumerProfileForm } from "@/components/consumer/consumer-profile-form"
import { AccountSecurityCard } from "@/components/shared/account-security-card"
import { ProfilePictureEditor } from "@/components/shared/profile-picture-editor"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { requireRole } from "@/lib/auth"
import { formatIndianPhone } from "@/lib/phone"

export const dynamic = "force-dynamic"

export default async function ConsumerProfilePage() {
  const session = await requireRole(["consumer"])
  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <Card className="min-w-0 py-0">
        <CardContent className="p-5 sm:p-6">
          <div className="flex min-w-0 items-center gap-4 sm:gap-5">
            <ProfilePictureEditor
              name={session.profile.name}
              currentUrl={session.profile.avatar_url}
            />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="min-w-0 text-xl font-bold [overflow-wrap:anywhere]">
                  {session.profile.name}
                </h1>
                <Badge variant="secondary">Consumer</Badge>
              </div>
              <p className="text-sm leading-relaxed [overflow-wrap:anywhere] text-muted-foreground">
                {session.profile.email}
                {session.profile.phone
                  ? ` • ${formatIndianPhone(session.profile.phone)}`
                  : ""}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
        <ConsumerProfileForm profile={session.profile} />
        <section
          className="min-w-0 space-y-6"
          aria-labelledby="account-settings"
        >
          <h2 id="account-settings" className="text-lg font-semibold">
            Account Settings
          </h2>
          <AccountSecurityCard showLogout={false} />
          <DeleteAccountCard />
        </section>
      </div>
    </div>
  )
}
