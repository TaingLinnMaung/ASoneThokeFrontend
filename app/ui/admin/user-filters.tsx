import { type FormEvent } from "react";
import { Search } from "lucide-react";
import { roles } from "@/app/lib/auth-types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { roleLabel } from "./role-label";

export function UserFilters({
  filter,
  isValidating,
}: {
  filter: (event: FormEvent<HTMLFormElement>) => void;
  isValidating: boolean;
}) {
  return (
    <form onSubmit={filter} className="flex flex-wrap items-end gap-3">
      <div className="min-w-48 flex-1 space-y-2">
        <Label htmlFor="user-search" className="text-xs">
          Search users
        </Label>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input
            id="user-search"
            name="q"
            maxLength={100}
            placeholder="Name or email…"
            className="bg-card pl-9"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="role-filter" className="text-xs">
          Role
        </Label>
        <NativeSelect id="role-filter" name="role" className="bg-card">
          <NativeSelectOption value="">All roles</NativeSelectOption>
          {roles.map((role) => (
            <NativeSelectOption key={role} value={role}>
              {roleLabel(role)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <div className="space-y-2">
        <Label htmlFor="status-filter" className="text-xs">
          Status
        </Label>
        <NativeSelect id="status-filter" name="status" className="bg-card">
          <NativeSelectOption value="">All statuses</NativeSelectOption>
          <NativeSelectOption value="active">Active</NativeSelectOption>
          <NativeSelectOption value="suspended">Suspended</NativeSelectOption>
        </NativeSelect>
      </div>
      <Button type="submit" variant="outline" disabled={isValidating}>
        Apply filters
      </Button>
    </form>
  );
}
