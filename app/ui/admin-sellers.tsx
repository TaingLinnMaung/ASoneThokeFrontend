"use client";

import { useState, type FormEvent } from "react";
import useSWR, { useSWRConfig } from "swr";
import { ArrowUpRight, Search, Store } from "lucide-react";
import type { AdminSeller, SellerStatus } from "@/app/lib/admin-types";
import { adminError, adminList, adminUpdate } from "@/app/lib/admin-api";
import { EmptyList, joinedDate, ListError, ListPagination, ListSkeleton, StatusBadge } from "@/app/ui/admin-shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const statuses: { value: SellerStatus; label: string }[] = [
  { value: "pending", label: "Pending" }, { value: "active", label: "Approved" },
  { value: "reject", label: "Rejected" }, { value: "suspend", label: "Suspended" },
];

function ReviewSeller({ seller, close, saved }: { seller: AdminSeller; close: () => void; saved: () => Promise<void> }) {
  const [status, setStatus] = useState<SellerStatus>(seller.status === "pending" ? "active" : seller.status);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const reason = String(new FormData(event.currentTarget).get("reason")).trim();
    setPending(true); setError("");
    try {
      await adminUpdate(`/api/admin/seller-profiles/${seller.id}/status`, { status, reason });
      await saved();
      close();
    } catch (problem) { setError(adminError(problem)); }
    finally { setPending(false); }
  }
  return <Dialog open onOpenChange={(open) => { if (!open && !pending) close(); }}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
    <DialogHeader><DialogTitle>Review seller request</DialogTitle><DialogDescription>Check the applicant’s details and record your decision.</DialogDescription></DialogHeader>
    <div className="space-y-4 rounded-lg border bg-muted/30 p-4"><div className="flex items-center justify-between gap-3"><p className="font-semibold">{seller.shop_name}</p><StatusBadge status={seller.status} /></div>
      <dl className="grid gap-3 text-sm"><div><dt className="text-xs text-muted-foreground">Applicant</dt><dd className="mt-1 break-words">{seller.user.name} · {seller.user.email}</dd></div><div><dt className="text-xs text-muted-foreground">Submitted</dt><dd className="mt-1">{joinedDate(seller.created_at)}</dd></div><div><dt className="text-xs text-muted-foreground">About the shop</dt><dd className="mt-1 whitespace-pre-wrap break-words leading-relaxed">{seller.description}</dd></div></dl>
      {seller.user.status === "suspended" && <p className="text-sm text-destructive">This applicant’s account is suspended. Seller approval will not restore their account access.</p>}
    </div>
    <form onSubmit={submit} className="space-y-4"><div className="space-y-2"><Label htmlFor="seller-decision">Decision</Label><NativeSelect id="seller-decision" value={status} onChange={(event) => setStatus(event.target.value as SellerStatus)} disabled={pending}>
      <NativeSelectOption value="active">Approve seller</NativeSelectOption><NativeSelectOption value="reject">Reject request</NativeSelectOption><NativeSelectOption value="suspend">Suspend seller</NativeSelectOption><NativeSelectOption value="pending">Return to pending</NativeSelectOption>
    </NativeSelect></div><div className="space-y-2"><Label htmlFor="seller-reason">Reason for this decision</Label><Textarea id="seller-reason" name="reason" placeholder="Explain what you verified or why this request needs action…" required maxLength={2000} disabled={pending} /><p className="text-xs text-muted-foreground">Your decision and reason will be saved in the review history.</p></div>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      <DialogFooter><Button type="button" variant="outline" disabled={pending} onClick={close}>Cancel</Button><Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save decision"}</Button></DialogFooter>
    </form>
  </DialogContent></Dialog>;
}

export function SellerRequests() {
  const [filters, setFilters] = useState({ q: "", status: "pending", page: 1 });
  const [selected, setSelected] = useState<AdminSeller | null>(null);
  const [notice, setNotice] = useState("");
  const { mutate: mutateCache } = useSWRConfig();
  const query = new URLSearchParams({ q: filters.q, status: filters.status, page: String(filters.page) });
  const { data, error, isValidating, mutate } = useSWR(`/api/admin/seller-profiles?${query}`, adminList<AdminSeller>);
  function filter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setFilters({ q: String(form.get("q")).trim(), status: String(form.get("status")), page: 1 });
  }
  async function saved() {
    setNotice("Seller decision saved.");
    await Promise.all([mutate(), mutateCache("/api/admin/overview")]);
  }
  return <div className="space-y-6"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Seller management</p><h1 className="mb-2 mt-3">Seller requests</h1><p className="text-sm text-muted-foreground">Review new applications and manage seller access to the marketplace.</p></div>
    <form onSubmit={filter} className="flex flex-wrap items-end gap-3"><div className="min-w-48 flex-1 space-y-2"><Label htmlFor="seller-search" className="text-xs">Search applicants</Label><div className="relative"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" /><Input id="seller-search" name="q" placeholder="Shop, name or email…" maxLength={100} className="bg-card pl-9" /></div></div><div className="space-y-2"><Label htmlFor="seller-filter" className="text-xs">Status</Label><NativeSelect id="seller-filter" name="status" defaultValue="pending" className="min-w-36 bg-card"><NativeSelectOption value="">All statuses</NativeSelectOption>{statuses.map((status) => <NativeSelectOption key={status.value} value={status.value}>{status.label}</NativeSelectOption>)}</NativeSelect></div><Button type="submit" variant="outline" disabled={isValidating}>Apply filters</Button></form>
    {notice && <p className="text-sm text-primary" role="status">{notice}</p>}
    {error ? <ListError error={error} retry={() => void mutate()} /> : <Card className="gap-0 overflow-hidden py-0 shadow-none">
      {!data ? <ListSkeleton /> : <>{data.data.length === 0 ? <EmptyList title={filters.status === "pending" && !filters.q ? "No requests waiting" : "No sellers found"} description="New applications appear here. Try another search or status to browse existing sellers." /> : <Table><TableHeader><TableRow><TableHead className="pl-5">Shop / applicant</TableHead><TableHead>Status</TableHead><TableHead>Requested</TableHead><TableHead className="pr-5 text-right"><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader><TableBody>{data.data.map((seller) => <TableRow key={seller.id}><TableCell className="py-4 pl-5"><div className="flex items-center gap-3"><span className="hidden rounded-lg bg-secondary p-2.5 text-secondary-foreground sm:block"><Store className="size-4" /></span><div><p className="font-medium">{seller.shop_name}</p><p className="mt-1 text-xs text-muted-foreground">{seller.user.name} · {seller.user.email}</p></div></div></TableCell><TableCell><StatusBadge status={seller.status} /></TableCell><TableCell className="text-sm text-muted-foreground">{joinedDate(seller.created_at)}</TableCell><TableCell className="pr-5 text-right"><Button variant="outline" size="sm" onClick={() => { setNotice(""); setSelected(seller); }}>Review<ArrowUpRight className="size-3.5" /></Button></TableCell></TableRow>)}</TableBody></Table>}
        <ListPagination meta={data.meta} busy={isValidating} onPage={(page) => setFilters({ ...filters, page })} /></>}
    </Card>}
    {selected && <ReviewSeller key={selected.id} seller={selected} close={() => setSelected(null)} saved={saved} />}
  </div>;
}
