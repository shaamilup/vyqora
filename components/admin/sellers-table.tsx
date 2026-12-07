"use client"

import * as React from "react"
import Link from "next/link"
import { FormSelect } from "@/components/form-select"
import type { VerificationStatus } from "@/lib/seller-verification"
import { toast } from "sonner"

import { setSellerShopStatusAction } from "@/app/actions/admin"
import { DeleteAccountDialog } from "@/components/admin/delete-account-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { SellerProfile, ShopStatus } from "@/lib/types/database"

export interface AdminSellerRow extends SellerProfile {
  profiles?: { name: string; email: string; status: string } | null
  productCount: number
  verificationStatus: VerificationStatus
}

export function SellersTable({ sellers }: { sellers: AdminSellerRow[] }) {
  const [busyId, setBusyId] = React.useState<string | null>(null)
  const [filter, setFilter] = React.useState("all")
  const filtered = sellers.filter(
    (seller) => filter === "all" || seller.verificationStatus === filter
  )

  async function updateStatus(userId: string, status: ShopStatus) {
    setBusyId(userId)
    const res = await setSellerShopStatusAction(userId, status)
    setBusyId(null)
    if (res?.error) toast.error(res.error)
    else toast.success(`Shop status updated to ${status}`)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <p className="text-sm font-medium">
          {sellers.filter((s) => s.verificationStatus === "pending").length}{" "}
          applications pending review
        </p>
        <FormSelect
          aria-label="Filter verification status"
          value={filter}
          onValueChange={setFilter}
          options={[
            { value: "all", label: "All verification statuses" },
            ...(
              ["not_started", "pending", "verified", "rejected"] as const
            ).map((value) => ({ value, label: value.replaceAll("_", " ") })),
          ]}
        />
      </div>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Shop Name</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Listings</TableHead>
                <TableHead>Shop Status</TableHead>
                <TableHead>Verification</TableHead>
                <TableHead className="text-end">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-8 text-center text-sm text-muted-foreground"
                  >
                    No sellers match this filter.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((seller) => (
                  <TableRow key={seller.user_id}>
                    <TableCell>
                      <p className="font-medium">{seller.shop_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {seller.contact_email || seller.profiles?.email || ""}
                      </p>
                    </TableCell>
                    <TableCell className="text-sm">
                      {seller.profiles?.name ?? "Seller"}
                    </TableCell>
                    <TableCell>{seller.productCount}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          seller.shop_status === "active"
                            ? "default"
                            : "secondary"
                        }
                        className="capitalize"
                      >
                        {seller.shop_status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col items-start gap-2">
                        <Badge
                          variant={
                            seller.verificationStatus === "verified"
                              ? "default"
                              : "secondary"
                          }
                        >
                          {seller.verificationStatus.replaceAll("_", " ")}
                        </Badge>
                        <Button asChild variant="outline">
                          <Link href={`/admin/sellers/${seller.user_id}`}>
                            Review application
                          </Link>
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell className="text-end">
                      <div className="flex flex-wrap justify-end gap-2">
                        {(["active", "pending", "paused"] as const).map(
                          (st) => (
                            <Button
                              key={st}
                              type="button"
                              variant={
                                seller.shop_status === st
                                  ? "default"
                                  : "outline"
                              }
                              disabled={
                                busyId === seller.user_id ||
                                seller.shop_status === st
                              }
                              onClick={() => updateStatus(seller.user_id, st)}
                            >
                              {st}
                            </Button>
                          )
                        )}
                        <DeleteAccountDialog
                          userId={seller.user_id}
                          name={seller.profiles?.name ?? "Seller"}
                          email={
                            seller.profiles?.email ?? seller.contact_email ?? ""
                          }
                          shopName={seller.shop_name}
                          disabled={busyId === seller.user_id}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
