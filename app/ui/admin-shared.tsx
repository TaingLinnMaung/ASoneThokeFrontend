"use client";

import { ChevronLeft, ChevronRight, SearchX } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import type { Paginated } from "@/app/lib/admin-types";
import { adminError } from "@/app/lib/admin-api";
import { ApiRequestError } from "@/app/lib/client-api";

export function StatusBadge({ status }: { status: string }) {
  const labels: Record<string, string> = { pending: "Pending", active: "Active", suspended: "Suspended", suspend: "Suspended", reject: "Rejected" };
  const color = status === "active" ? "border-emerald-600/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
    : status === "pending" ? "border-amber-600/20 bg-amber-500/10 text-amber-700 dark:text-amber-300"
    : "border-rose-600/20 bg-rose-500/10 text-rose-700 dark:text-rose-300";
  return <Badge variant="outline" className={color}><span className="mr-1 size-1.5 rounded-full bg-current" />{labels[status] ?? status}</Badge>;
}
export function ListError({ error, retry }: { error: unknown; retry: () => void }) {
  return <Alert variant="destructive"><AlertDescription className="flex flex-wrap items-center gap-3">{adminError(error)}
    {error instanceof ApiRequestError && error.status === 401 ? <Button asChild size="sm" variant="outline"><Link href="/login">Sign in</Link></Button>
      : <Button type="button" size="sm" variant="outline" onClick={retry}>Try again</Button>}
  </AlertDescription></Alert>;
}
export function ListSkeleton() { return <div className="space-y-4 p-6" role="status" aria-label="Loading records">{[0, 1, 2, 3].map((row) => <Skeleton key={row} className="h-12 w-full" />)}</div>; }
export function EmptyList({ title, description }: { title: string; description: string }) {
  return <div className="flex flex-col items-center gap-3 px-6 py-16 text-center"><span className="rounded-full bg-muted p-3"><SearchX className="size-6 text-muted-foreground" /></span><h2 className="text-base">{title}</h2><p className="max-w-sm text-sm text-muted-foreground">{description}</p></div>;
}
export function ListPagination({ meta, busy, onPage }: { meta: Paginated<unknown>["meta"]; busy: boolean; onPage: (page: number) => void }) {
  return <div className="flex flex-wrap items-center justify-between gap-4 border-t px-5 py-4 text-sm"><span className="text-muted-foreground">{meta.from ?? 0}–{meta.to ?? 0} of {meta.total} results</span>
    <div className="flex items-center gap-3"><span className="text-xs text-muted-foreground">Page {meta.current_page} of {meta.last_page}</span><Button size="icon-sm" variant="outline" aria-label="Previous page" disabled={busy || meta.current_page <= 1} onClick={() => onPage(meta.current_page - 1)}><ChevronLeft /></Button><Button size="icon-sm" variant="outline" aria-label="Next page" disabled={busy || meta.current_page >= meta.last_page} onClick={() => onPage(meta.current_page + 1)}><ChevronRight /></Button></div>
  </div>;
}
export function joinedDate(value: string) { return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Yangon" }).format(new Date(value)); }
