import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

export function AssetFilters({
  query,
  status,
  setQuery,
  setStatus,
}: {
  query: string;
  status: string;
  setQuery: (query: string) => void;
  setStatus: (status: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-end gap-4 border-b p-5">
      <div className="min-w-48 flex-1">
        <Label htmlFor="file-search" className="mb-2">
          Find a file on this page
        </Label>
        <div className="relative">
          <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
          <Input
            id="file-search"
            className="pl-9"
            placeholder="Search filenames…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>
      <div>
        <Label htmlFor="file-status" className="mb-2">
          Status on this page
        </Label>
        <NativeSelect
          id="file-status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          {[
            "all",
            "ready",
            "pending",
            "validating",
            "rejected",
            "expired",
            "deleting",
            "deleted",
          ].map((value) => (
            <NativeSelectOption key={value} value={value}>
              {value === "all" ? "All statuses" : value.charAt(0).toUpperCase() + value.slice(1)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
    </div>
  );
}
