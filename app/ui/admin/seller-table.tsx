import { ArrowUpRight, Store } from "lucide-react";
import type { AdminSeller } from "@/app/lib/admin-types";
import { joinedDate, StatusBadge } from "@/app/ui/admin-shared";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function SellerTable({
  rows,
  select,
}: {
  rows: AdminSeller[];
  select: (row: AdminSeller) => void;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-5">Shop / applicant</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Requested</TableHead>
          <TableHead className="pr-5 text-right">
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((seller) => (
          <TableRow key={seller.id}>
            <TableCell className="py-4 pl-5">
              <div className="flex items-center gap-3">
                <span className="hidden rounded-lg bg-secondary p-2.5 text-secondary-foreground sm:block">
                  <Store className="size-4" />
                </span>
                <div>
                  <p className="font-medium">{seller.shop_name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {seller.user.name} · {seller.user.email}
                  </p>
                </div>
              </div>
            </TableCell>
            <TableCell>
              <StatusBadge status={seller.status} />
            </TableCell>
            <TableCell className="text-sm text-muted-foreground">
              {joinedDate(seller.created_at)}
            </TableCell>
            <TableCell className="pr-5 text-right">
              <Button variant="outline" size="sm" onClick={() => select(seller)}>
                Review
                <ArrowUpRight className="size-3.5" />
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
