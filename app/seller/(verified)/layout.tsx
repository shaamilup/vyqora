import { SellerShell } from "@/components/shells/seller-shell"
import { requireVerifiedSeller } from "@/lib/auth"

export const dynamic = "force-dynamic"

export default async function SellerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireVerifiedSeller()
  const shopName =
    session.sellerProfile?.shop_name ?? `${session.profile.name} Studio`
  const shopStatus = session.sellerProfile?.shop_status ?? "active"

  return (
    <SellerShell
      shopName={shopName}
      shopStatus={shopStatus}
      email={session.profile.email}
      imageUrl={session.sellerProfile?.logo_url || session.profile.avatar_url}
    >
      {children}
    </SellerShell>
  )
}
