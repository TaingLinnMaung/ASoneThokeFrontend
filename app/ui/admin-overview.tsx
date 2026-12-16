"use client";
import { overview } from "@/app/lib/api/schemas/admin";

import Link from "next/link";
import useSWR from "swr";
import { ArrowRight, Clock3, Store, UserRoundCheck, Users } from "lucide-react";
import { requestData } from "@/app/lib/client-api";
import { useAdminUser } from "@/app/ui/admin-shell";
import { ListError, ListSkeleton } from "@/app/ui/admin-shared";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function AdminOverviewPanel() {
  const user = useAdminUser();
  const { data, error, mutate } = useSWR("/api/admin/overview", (url) => requestData(url, overview));
  return <div className="space-y-8">
    <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Marketplace overview</p><h1 className="mb-2 mt-3">Welcome back, {user.name.split(" ")[0]}.</h1><p className="text-sm text-muted-foreground">Review seller applications and keep your community running smoothly.</p></div>
    {error ? <ListError error={error} retry={() => void mutate()} /> : !data ? <ListSkeleton /> : <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[
        { label: "Total users", count: data.users_count, icon: Users, description: "Registered accounts" },
        { label: "Pending requests", count: data.pending_sellers_count, icon: Clock3, description: "Awaiting your review" },
        { label: "Active sellers", count: data.active_sellers_count, icon: Store, description: "Approved seller profiles" },
        { label: "Suspended users", count: data.suspended_users_count, icon: UserRoundCheck, description: "Accounts with restricted access" },
      ].map((stat) => <Card key={stat.label} className="gap-4 p-5 shadow-none"><div className="flex items-center justify-between"><p className="text-sm font-medium text-muted-foreground">{stat.label}</p><stat.icon className="size-4 text-muted-foreground" /></div><p className="text-3xl font-semibold tabular-nums tracking-tight">{stat.count.toLocaleString()}</p><p className="text-xs text-muted-foreground">{stat.description}</p></Card>)}</div>
      <Card className="overflow-hidden border-primary/20 bg-primary/5 p-6 shadow-none md:p-8"><div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between"><div className="space-y-2"><div className="mb-4 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Store className="size-5" /></div><h2>{data.pending_sellers_count > 0 ? `${data.pending_sellers_count} seller ${data.pending_sellers_count === 1 ? "request needs" : "requests need"} your attention` : "You’re all caught up"}</h2><p className="max-w-lg text-sm leading-relaxed text-muted-foreground">{data.pending_sellers_count > 0 ? "Review shop details and applicant information before approving new sellers." : "There are no pending seller applications. You can still browse and manage existing seller profiles."}</p></div><Button asChild className="w-fit shrink-0"><Link href="/admin/seller-requests">Review seller requests<ArrowRight /></Link></Button></div></Card>
      <div className="grid gap-4 md:grid-cols-2"><Card className="gap-3 p-6 shadow-none"><h2 className="text-base">Your community</h2><p className="text-sm text-muted-foreground">Find accounts by name or email and view their current access.</p><Button asChild variant="outline" className="mt-2 w-fit"><Link href="/admin/users">Browse users<ArrowRight /></Link></Button></Card><Card className="gap-3 p-6 shadow-none"><h2 className="text-base">Your permissions</h2><p className="text-sm leading-relaxed text-muted-foreground">{user.role === "super-admin" ? "You can review seller requests, manage user roles, and suspend or restore accounts." : "You can review seller requests and browse user accounts. Role changes and account suspension are managed by super admins."}</p></Card></div>
    </>}
  </div>;
}
