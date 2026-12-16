import { Settings2 } from "lucide-react";
import type { AdminUser } from "@/app/lib/admin-types";
import { useAdminUser } from "@/app/ui/admin-shell";
import { joinedDate, StatusBadge } from "@/app/ui/admin-shared";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { roleLabel } from "./role-label";

export function UserTable({
  rows,
  select,
}: {
  rows: AdminUser[];
  select: (row: AdminUser) => void;
}) {
  const current = useAdminUser();
  const canManage = current.role === "super-admin";
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-5">User</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Joined</TableHead>
          {canManage && (
            <TableHead className="pr-5 text-right">
              <span className="sr-only">Actions</span>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((user) => (
          <TableRow key={user.id}>
            <TableCell className="py-4 pl-5">
              <div className="flex items-center gap-3">
                <span className="hidden size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-medium text-secondary-foreground sm:flex">
                  {user.name.slice(0, 2).toUpperCase()}
                </span>
                <div>
                  <p className="font-medium">
                    {user.name}
                    {current.id === user.id && (
                      <span className="ml-2 text-xs font-normal text-muted-foreground">(you)</span>
                    )}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">{user.email}</p>
                </div>
              </div>
            </TableCell>
            <TableCell>
              <Badge variant="secondary">{roleLabel(user.role)}</Badge>
            </TableCell>
            <TableCell>
              <StatusBadge status={user.status} />
            </TableCell>
            <TableCell className="text-muted-foreground">{joinedDate(user.created_at)}</TableCell>
            {canManage && (
              <TableCell className="pr-5 text-right">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={current.id === user.id}
                  onClick={() => select(user)}
                >
                  <Settings2 className="size-3.5" />
                  Manage
                </Button>
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
