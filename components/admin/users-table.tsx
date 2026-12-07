"use client"

import * as React from "react"
import { Search } from "lucide-react"
import { FormSelect } from "@/components/form-select"
import { toast } from "sonner"

import { setUserStatusAction } from "@/app/actions/admin"
import { DeleteAccountDialog } from "@/components/admin/delete-account-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { Profile } from "@/lib/types/database"

export interface AdminUserRow extends Profile {
  seller_profiles?: { shop_name: string } | null
}

export function UsersTable({
  users,
  currentAdminId,
}: {
  users: AdminUserRow[]
  currentAdminId: string
}) {
  const [search, setSearch] = React.useState("")
  const [roleFilter, setRoleFilter] = React.useState("all")
  const [busyId, setBusyId] = React.useState<string | null>(null)

  const filtered = users.filter((u) => {
    const matchesSearch =
      !search.trim() ||
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
    const matchesRole = roleFilter === "all" || u.role === roleFilter
    return matchesSearch && matchesRole
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search users by name or email..."
            className="ps-9"
          />
        </div>
        <FormSelect
          value={roleFilter}
          onValueChange={setRoleFilter}
          aria-label="Filter users by role"
          options={[
            { value: "all", label: "All roles" },
            { value: "consumer", label: "Consumer" },
            { value: "seller", label: "Seller" },
            { value: "admin", label: "Admin" },
          ]}
        />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-end">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="py-8 text-center text-sm text-muted-foreground"
                  >
                    No matching users found.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((user) => {
                  const isSelf = user.id === currentAdminId
                  const nextStatus =
                    user.status === "active" ? "suspended" : "active"
                  return (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.name}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {user.email}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {user.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            user.status === "active" ? "default" : "destructive"
                          }
                          className="capitalize"
                        >
                          {user.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-end">
                        <div className="flex flex-wrap justify-end gap-2">
                          <Button
                            type="button"
                            variant={
                              user.status === "active" ? "outline" : "default"
                            }
                            disabled={isSelf || busyId === user.id}
                            onClick={async () => {
                              setBusyId(user.id)
                              const res = await setUserStatusAction(
                                user.id,
                                nextStatus
                              )
                              setBusyId(null)
                              if (res?.error) toast.error(res.error)
                              else toast.success(`User marked ${nextStatus}`)
                            }}
                          >
                            {isSelf
                              ? "Current Admin"
                              : user.status === "active"
                                ? "Suspend"
                                : "Activate"}
                          </Button>
                          {user.role !== "admin" && !isSelf && (
                            <DeleteAccountDialog
                              userId={user.id}
                              name={user.name}
                              email={user.email}
                              shopName={user.seller_profiles?.shop_name}
                              disabled={busyId === user.id}
                            />
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
