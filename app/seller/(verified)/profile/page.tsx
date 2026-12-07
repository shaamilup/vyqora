import { SellerProfileForm } from "@/components/seller/seller-profile-form"
import { AccountSecurityCard } from "@/components/shared/account-security-card"
import { ProfilePictureEditor } from "@/components/shared/profile-picture-editor"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { requireVerifiedSeller } from "@/lib/auth"
import { VerifiedSellerBadge } from "@/components/shared/verified-seller-badge"

export const dynamic = "force-dynamic"

export default async function SellerProfilePage() {
  const session = await requireVerifiedSeller()
  const shopName =
    session.sellerProfile?.shop_name ?? `${session.profile.name} Studio`

  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <Card className="min-w-0 py-0">
        <CardContent className="p-5 sm:p-6">
          <div className="flex min-w-0 items-center gap-4 sm:gap-5">
            <ProfilePictureEditor
              name={shopName}
              currentUrl={session.sellerProfile?.logo_url}
              label="Shop picture"
            />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="min-w-0 text-xl font-bold [overflow-wrap:anywhere]">
                  {shopName}
                </h1>
                <VerifiedSellerBadge />
                <Badge variant="secondary">Seller</Badge>
              </div>
              <p className="text-sm leading-relaxed [overflow-wrap:anywhere] text-muted-foreground">
                Owner: {session.profile.name} • {session.profile.email}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
        <SellerProfileForm
          profile={session.profile}
          sellerProfile={session.sellerProfile}
        />
        <AccountSecurityCard showLogout={false} />
      </div>
    </div>
  )
}
