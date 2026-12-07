import { requireRole } from "@/lib/auth"

export const dynamic = "force-dynamic"

export default async function SellerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await requireRole(["seller"])
  return children
}
