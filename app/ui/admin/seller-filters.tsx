import { type FormEvent } from "react";
import { Search } from "lucide-react";
import type { SellerStatus } from "@/app/lib/admin-types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

const statuses: { value: SellerStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "active", label: "Approved" },
  { value: "reject", label: "Rejected" },
  { value: "suspend", label: "Suspended" },
];

export function SellerFilters({
  filter,
  isValidating,
}: {
  filter: (event: FormEvent<HTMLFormElement>) => void;
  isValidating: boolean;
}) {
  return (
    <form onSubmit={filter} className="flex flex-wrap items-end gap-3">
      <div className="min-w-48 flex-1 space-y-2">
        <Label htmlFor="seller-search" className="text-xs">
          Search applicants
        </Label>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input
            id="seller-search"
            name="q"
            placeholder="Shop, name or email…"
            maxLength={100}
            className="bg-card pl-9"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="seller-filter" className="text-xs">
          Status
        </Label>
        <NativeSelect
          id="seller-filter"
          name="status"
          defaultValue="pending"
          className="min-w-36 bg-card"
        >
          <NativeSelectOption value="">All statuses</NativeSelectOption>
          {statuses.map((status) => (
            <NativeSelectOption key={status.value} value={status.value}>
              {status.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <Button type="submit" variant="outline" disabled={isValidating}>
        Apply filters
      </Button>
    </form>
  );
}
