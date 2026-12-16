import type { ReactNode } from "react";
import type { Paginated } from "@/app/lib/admin-types";
import { ListError, ListPagination, ListSkeleton } from "@/app/ui/admin-shared";
import { Card } from "@/components/ui/card";

type DirectoryResultsProps = {
  error: unknown;
  retry: () => void;
  meta?: Paginated<unknown>["meta"];
  busy: boolean;
  onPage: (page: number) => void;
  children: ReactNode;
};

export function DirectoryResults({
  error,
  retry,
  meta,
  busy,
  onPage,
  children,
}: DirectoryResultsProps) {
  if (error) return <ListError error={error} retry={retry} />;
  return (
    <Card className="gap-0 overflow-hidden py-0 shadow-none">
      {meta ? (
        <>
          {children}
          <ListPagination meta={meta} busy={busy} onPage={onPage} />
        </>
      ) : (
        <ListSkeleton />
      )}
    </Card>
  );
}
