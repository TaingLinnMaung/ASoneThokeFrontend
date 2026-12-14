"use client";

import { useState, type FormEvent } from "react";
import useSWR, { useSWRConfig } from "swr";
import { Search, Settings2 } from "lucide-react";
import type { AdminUser } from "@/app/lib/admin-types";
import { roles, type UserRole } from "@/app/lib/auth-types";
import { adminError, adminList, adminUpdate } from "@/app/lib/admin-api";
import { useAdminUser } from "@/app/ui/admin-shell";
import { EmptyList, joinedDate, ListError, ListPagination, ListSkeleton, StatusBadge } from "@/app/ui/admin-shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const roleLabel = (role: UserRole) => role === "super-admin" ? "Super admin" : role === "admin" ? "Admin" : "User";

function ManageUser({ user, close, saved }: { user: AdminUser; close: () => void; saved: () => Promise<void> }) {
  const current = useAdminUser();
  const [action, setAction] = useState("role");
  const [role, setRole] = useState(user.role);
  const [status, setStatus] = useState(user.status);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const self = user.id === current.id;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    setPending(true); setError("");
    try {
      if (action === "role") await adminUpdate(`/api/users/${user.id}/role`, { role });
      else await adminUpdate(`/api/admin/users/${user.id}/status`, { status, reason: String(form.get("reason")).trim() });
      await saved(); close();
    } catch (problem) { setError(adminError(problem)); }
    finally { setPending(false); }
  }
  return <Dialog open onOpenChange={(open) => { if (!open && !pending) close(); }}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md"><DialogHeader><DialogTitle>Manage user</DialogTitle><DialogDescription>{user.name} · {user.email}</DialogDescription></DialogHeader>
    {self ? <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">You cannot demote or suspend your own super-admin account.</p> : <form onSubmit={submit} className="space-y-5"><div className="space-y-2"><Label htmlFor="user-action">What would you like to change?</Label><NativeSelect id="user-action" value={action} onChange={(event) => { setAction(event.target.value); setError(""); }} disabled={pending}><NativeSelectOption value="role">Platform role</NativeSelectOption><NativeSelectOption value="status">Account status</NativeSelectOption></NativeSelect></div>
      {action === "role" ? <div className="space-y-2"><Label htmlFor="user-role">Platform role</Label><NativeSelect id="user-role" value={role} onChange={(event) => setRole(event.target.value as UserRole)} disabled={pending}>{roles.map((value) => <NativeSelectOption key={value} value={value}>{roleLabel(value)}</NativeSelectOption>)}</NativeSelect><p className="text-xs leading-relaxed text-muted-foreground">Admins can review sellers and view users. Super admins can also manage roles and account status.</p></div>
        : <><div className="space-y-2"><Label htmlFor="user-status">Account status</Label><NativeSelect id="user-status" value={status} onChange={(event) => setStatus(event.target.value as AdminUser["status"])} disabled={pending}><NativeSelectOption value="active">Active</NativeSelectOption><NativeSelectOption value="suspended">Suspended</NativeSelectOption></NativeSelect><p className="text-xs text-muted-foreground">Suspended users cannot sign in or access marketplace content.</p></div><div className="space-y-2"><Label htmlFor="user-reason">Reason for this change</Label><Textarea name="reason" id="user-reason" required maxLength={2000} disabled={pending} placeholder="Describe why this account’s access is changing…" /></div></>}
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      <DialogFooter><Button type="button" variant="outline" onClick={close} disabled={pending}>Cancel</Button><Button type="submit" disabled={pending || (action === "role" ? role === user.role : status === user.status)}>{pending ? "Saving…" : "Save change"}</Button></DialogFooter>
    </form>}
  </DialogContent></Dialog>;
}

export function AdminUsers() {
  const current = useAdminUser();
  const canManage = current.role === "super-admin";
  const [filters, setFilters] = useState({ q: "", role: "", status: "", page: 1 });
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [notice, setNotice] = useState("");
  const { mutate: mutateCache } = useSWRConfig();
  const query = new URLSearchParams({ q: filters.q, role: filters.role, status: filters.status, page: String(filters.page) });
  const { data, error, isValidating, mutate } = useSWR(`/api/admin/users?${query}`, adminList<AdminUser>);
  function filter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setFilters({ q: String(form.get("q")).trim(), role: String(form.get("role")), status: String(form.get("status")), page: 1 });
  }
  async function saved() { setNotice("User account updated."); await Promise.all([mutate(), mutateCache("/api/admin/overview")]); }
  return <div className="space-y-6"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Community</p><h1 className="mb-2 mt-3">Users</h1><p className="text-sm text-muted-foreground">{canManage ? "Find accounts, manage platform roles, and control account access." : "Browse registered accounts and their current roles. Only super admins can change account access."}</p></div>
    <form onSubmit={filter} className="flex flex-wrap items-end gap-3"><div className="min-w-48 flex-1 space-y-2"><Label htmlFor="user-search" className="text-xs">Search users</Label><div className="relative"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" /><Input id="user-search" name="q" maxLength={100} placeholder="Name or email…" className="bg-card pl-9" /></div></div><div className="space-y-2"><Label htmlFor="role-filter" className="text-xs">Role</Label><NativeSelect id="role-filter" name="role" className="bg-card"><NativeSelectOption value="">All roles</NativeSelectOption>{roles.map((role) => <NativeSelectOption key={role} value={role}>{roleLabel(role)}</NativeSelectOption>)}</NativeSelect></div><div className="space-y-2"><Label htmlFor="status-filter" className="text-xs">Status</Label><NativeSelect id="status-filter" name="status" className="bg-card"><NativeSelectOption value="">All statuses</NativeSelectOption><NativeSelectOption value="active">Active</NativeSelectOption><NativeSelectOption value="suspended">Suspended</NativeSelectOption></NativeSelect></div><Button type="submit" variant="outline" disabled={isValidating}>Apply filters</Button></form>
    {notice && <p className="text-sm text-primary" role="status">{notice}</p>}
    {error ? <ListError error={error} retry={() => void mutate()} /> : <Card className="gap-0 overflow-hidden py-0 shadow-none">{!data ? <ListSkeleton /> : <>{data.data.length === 0 ? <EmptyList title="No matching users" description="Try another name, email address, role or account status." /> : <Table><TableHeader><TableRow><TableHead className="pl-5">User</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead><TableHead>Joined</TableHead>{canManage && <TableHead className="pr-5 text-right"><span className="sr-only">Actions</span></TableHead>}</TableRow></TableHeader><TableBody>{data.data.map((user) => <TableRow key={user.id}><TableCell className="py-4 pl-5"><div className="flex items-center gap-3"><span className="hidden size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-medium text-secondary-foreground sm:flex">{user.name.slice(0, 2).toUpperCase()}</span><div><p className="font-medium">{user.name}{current.id === user.id && <span className="ml-2 text-xs font-normal text-muted-foreground">(you)</span>}</p><p className="mt-1 text-xs text-muted-foreground">{user.email}</p></div></div></TableCell><TableCell><Badge variant="secondary">{roleLabel(user.role)}</Badge></TableCell><TableCell><StatusBadge status={user.status} /></TableCell><TableCell className="text-muted-foreground">{joinedDate(user.created_at)}</TableCell>{canManage && <TableCell className="pr-5 text-right"><Button variant="outline" size="sm" disabled={current.id === user.id} onClick={() => { setNotice(""); setSelected(user); }}><Settings2 className="size-3.5" />Manage</Button></TableCell>}</TableRow>)}</TableBody></Table>}
      <ListPagination meta={data.meta} busy={isValidating} onPage={(page) => setFilters({ ...filters, page })} /></>}</Card>}
    {selected && <ManageUser key={selected.id} user={selected} close={() => setSelected(null)} saved={saved} />}
  </div>;
}
