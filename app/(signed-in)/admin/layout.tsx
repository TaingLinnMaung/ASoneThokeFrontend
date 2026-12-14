import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { laravel, sessionToken } from "@/app/lib/laravel";
import type { AdminOverview } from "@/app/lib/admin-types";
import { AdminShell } from "@/app/ui/admin-shell";
import { Button } from "@/components/ui/button";

async function AdminAccess({ children }: { children: ReactNode }) {
  const token = await sessionToken();
  if (!token) redirect("/login");
  const response = await laravel("/admin/overview", { token });
  if (response.status === 401) redirect("/login");
  if (response.status === 403) redirect("/account");
  if (!response.ok) {
    return <main className="account-shell"><h1>Administration is unavailable</h1><p className="mb-6 text-muted-foreground">We couldn’t connect to the account service. Please try again shortly.</p><Button asChild variant="outline"><Link href="/account">Back to account</Link></Button></main>;
  }
  const { data }: { data: AdminOverview } = await response.json();
  return <AdminShell user={data.user}>{children}</AdminShell>;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<div className="grid min-h-dvh place-items-center text-sm text-muted-foreground" role="status">Loading administration…</div>}><AdminAccess>{children}</AdminAccess></Suspense>;
}
