"use client";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { sellerError } from "@/app/lib/seller-workspace-api";
import { Skeleton } from "@/components/ui/skeleton";
export function SellerHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description: string; action?: ReactNode }) {
  return <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div>{eyebrow && <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">{eyebrow}</p>}<h1 className="m-0 text-3xl">{title}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p></div>{action}</div>;
}
export function SellerStatus({ status }: { status: string }) {
  const positive = ["ready", "active", "published"].includes(status);
  const negative = ["failed", "rejected", "reject", "suspend", "blocked"].includes(status);
  const labels: Record<string, string> = { pending: "Pending", validating: "Checking file", deleting: "Deleting", reject: "Not approved", suspend: "Suspended" };
  return <Badge variant="outline" className={positive ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : negative ? "border-destructive/25 bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"}>{labels[status] ?? status.charAt(0).toUpperCase() + status.slice(1)}</Badge>;
}
export function SellerError({ error, retry }: { error: unknown; retry?: () => void }) {
  if (!error) return null;
  return <Alert variant="destructive"><AlertDescription className="flex flex-wrap items-center justify-between gap-3"><span>{sellerError(error)}</span>{retry && <Button size="sm" variant="outline" onClick={retry}>Try again</Button>}</AlertDescription></Alert>;
}
export function SellerLoading() { return <div className="space-y-4" role="status" aria-label="Loading seller workspace"><Skeleton className="h-10 w-56" /><Skeleton className="h-32 w-full" /><Skeleton className="h-52 w-full" /></div>; }
export function SellerEmpty({ title, children }: { title: string; children: ReactNode }) { return <div className="grid justify-items-center gap-3 px-5 py-14 text-center"><h2 className="text-lg">{title}</h2><div className="max-w-md text-sm leading-6 text-muted-foreground">{children}</div></div>; }
