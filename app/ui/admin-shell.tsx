"use client";

import { createContext, useContext, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, LayoutDashboard, ShieldCheck, Store, Users, UserRound } from "lucide-react";
import type { AdminUser } from "@/app/lib/admin-types";
import { SignOutButton } from "@/app/ui/account-controls";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader,
  SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarRail, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";

const AdminContext = createContext<AdminUser | null>(null);
export function useAdminUser() {
  const user = useContext(AdminContext);
  if (!user) throw new Error("Admin user context is missing.");
  return user;
}
const navigation = [
  { title: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { title: "Seller requests", href: "/admin/seller-requests", icon: Store },
  { title: "Users", href: "/admin/users", icon: Users },
];

function AdminSidebar({ user }: { user: AdminUser }) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  return <Sidebar collapsible="icon" variant="inset">
    <SidebarHeader className="px-3 py-5">
      <SidebarMenu><SidebarMenuItem><SidebarMenuButton asChild size="lg" className="hover:bg-transparent">
        <Link href="/admin" onClick={() => setOpenMobile(false)}>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"><ShieldCheck className="size-5" /></span>
          <span className="grid gap-0.5"><span className="font-semibold tracking-tight">ASoneThoke</span><span className="text-xs text-muted-foreground">Administration</span></span>
        </Link>
      </SidebarMenuButton></SidebarMenuItem></SidebarMenu>
    </SidebarHeader>
    <SidebarContent>
      <SidebarGroup><SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-[0.16em]">Workspace</SidebarGroupLabel>
        <SidebarMenu className="gap-1.5">{navigation.map((item) => <SidebarMenuItem key={item.href}>
          <SidebarMenuButton asChild isActive={pathname === item.href} tooltip={item.title} className="h-10 data-[active=true]:font-semibold">
            <Link href={item.href} aria-current={pathname === item.href ? "page" : undefined} onClick={() => setOpenMobile(false)}><item.icon /><span>{item.title}</span></Link>
          </SidebarMenuButton>
        </SidebarMenuItem>)}</SidebarMenu>
      </SidebarGroup>
      <SidebarGroup className="mt-auto"><SidebarGroupLabel>Quick links</SidebarGroupLabel><SidebarMenu>
        <SidebarMenuItem><SidebarMenuButton asChild tooltip="My account"><Link href="/account"><UserRound /><span>My account</span></Link></SidebarMenuButton></SidebarMenuItem>
        <SidebarMenuItem><SidebarMenuButton asChild tooltip="Visit marketplace"><Link href="/"><ArrowUpRight /><span>Visit marketplace</span></Link></SidebarMenuButton></SidebarMenuItem>
      </SidebarMenu></SidebarGroup>
    </SidebarContent>
    <SidebarFooter className="border-t p-3">
      <div className="flex items-center gap-3 rounded-lg p-1"><span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">{user.name.slice(0, 2).toUpperCase()}</span>
        <div className="min-w-0 group-data-[collapsible=icon]:hidden"><p className="truncate text-sm font-medium">{user.name}</p><p className="truncate text-xs text-muted-foreground">{user.email}</p></div>
      </div>
      <div className="group-data-[collapsible=icon]:hidden"><SignOutButton /></div>
    </SidebarFooter>
    <SidebarRail />
  </Sidebar>;
}

export function AdminShell({ user, children }: { user: AdminUser; children: ReactNode }) {
  const pathname = usePathname();
  const title = navigation.find((item) => item.href === pathname)?.title ?? "Administration";
  return <AdminContext.Provider value={user}><SidebarProvider><AdminSidebar user={user} /><SidebarInset className="min-w-0 bg-background">
    <header className="flex h-16 shrink-0 items-center gap-3 border-b bg-card px-4 md:px-8">
      <SidebarTrigger /><Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-4" />
      <span className="hidden text-sm text-muted-foreground sm:inline">Administration</span><span className="hidden text-muted-foreground/50 sm:inline">/</span><span className="text-sm font-medium">{title}</span>
      <Badge variant="secondary" className="ml-auto gap-1.5"><ShieldCheck className="size-3" />{user.role === "super-admin" ? "Super admin" : "Admin"}</Badge>
    </header>
    <main id="admin-main" className="mx-auto w-full max-w-7xl p-4 md:p-8 lg:p-10">{children}</main>
  </SidebarInset></SidebarProvider></AdminContext.Provider>;
}
