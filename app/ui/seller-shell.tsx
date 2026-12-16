"use client";
import { user as userSchema } from "@/app/lib/api/schemas/auth";
import { sellerProfile } from "@/app/lib/api/schemas/seller";
import { createContext, useContext, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import useSWR from "swr";
import { LayoutDashboard, Package, FolderOpen, Store, ArrowLeft, RefreshCw } from "lucide-react";
import { accountKey, requestData } from "@/app/lib/client-api";
import type { User } from "@/app/lib/auth-types";
import type { SellerProfile } from "@/app/lib/seller-types";
import { useSignInRedirect } from "@/app/ui/use-sign-in-redirect";
import { SignOutButton } from "@/app/ui/account-controls";
import { SellerError, SellerLoading, SellerStatus } from "@/app/ui/seller-shared";
import { Button } from "@/components/ui/button";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
const SellerSessionContext = createContext<{ loading: boolean; unauthorized: boolean; error: unknown; retry: () => void } | null>(null);
const SellerContext = createContext<{ user: User; profile: SellerProfile | null } | null>(null);
export function useSeller() { const value = useContext(SellerContext); if (!value) throw new Error("Seller context is missing."); return value; }
const nav = [{ title: "Overview", href: "/seller", icon: LayoutDashboard }, { title: "Products", href: "/seller/products", icon: Package }, { title: "File library", href: "/seller/assets", icon: FolderOpen }, { title: "Store profile", href: "/seller/profile", icon: Store }];
function SellerNavigation({ user, profile }: { user: User | null | undefined; profile: SellerProfile | null }) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  return <Sidebar variant="inset"><SidebarHeader className="p-5"><Link href="/seller" className="flex items-center gap-3" onClick={() => setOpenMobile(false)}><span className="rounded-xl bg-primary p-2.5 text-primary-foreground"><Store className="size-5" /></span><span><span className="block font-semibold tracking-tight">ASoneThoke</span><span className="text-xs text-muted-foreground">Seller workspace</span></span></Link></SidebarHeader>
    <SidebarContent><SidebarGroup><SidebarGroupLabel>Your store</SidebarGroupLabel><SidebarMenu className="gap-1">{nav.map(({ title, href, icon: Icon }) => { const active = pathname === href || (href !== "/seller" && pathname.startsWith(href + "/")); return <SidebarMenuItem key={href}><SidebarMenuButton asChild isActive={active} className="h-11"><Link href={href} aria-current={active ? "page" : undefined} onClick={() => setOpenMobile(false)}><Icon /><span>{title}</span></Link></SidebarMenuButton></SidebarMenuItem>; })}</SidebarMenu></SidebarGroup>
      <div className="mx-4 mt-auto rounded-xl border bg-muted/50 p-4"><p className="mb-2 truncate text-sm font-semibold">{profile?.shop_name ?? "Your next chapter starts here"}</p><p className="text-xs leading-5 text-muted-foreground">Create something useful. Give it a home in your store.</p></div></SidebarContent>
    <SidebarFooter className="gap-3 p-4"><Link href="/account" className="flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="size-4" />My account</Link><div className="border-t pt-3"><p className="truncate text-sm font-medium">{user?.name ?? "Your account"}</p><p className="mb-3 truncate text-xs text-muted-foreground">{user?.email ?? "Loading account…"}</p>{user && <SignOutButton />}</div></SidebarFooter></Sidebar>;
}
export function SellerShell({ children }: { children: ReactNode }) {
  const { data: user, error: userError, mutate: reloadUser } = useSWR(accountKey, (url) => requestData(url, userSchema));
  const { data: profile, error, mutate, isValidating } = useSWR("/api/seller/profile", (url) => requestData(url, sellerProfile, undefined, { allowMissing: true }), { refreshInterval: 30_000 });
  const unauthorizedUser = useSignInRedirect(userError);
  const unauthorizedProfile = useSignInRedirect(error);
  const loading = !user || profile === undefined;
  const session = { loading, unauthorized: unauthorizedUser || unauthorizedProfile, error: error || userError, retry: () => { void mutate(); void reloadUser(); } };
  return <SellerSessionContext.Provider value={session}><SellerContext.Provider value={user && profile !== undefined ? { user, profile } : null}><SidebarProvider key={user?.id ?? "loading"}><SellerNavigation user={user} profile={profile ?? null} /><SidebarInset className="min-w-0 bg-background"><header className="flex h-16 items-center gap-3 border-b bg-card px-4 md:px-8"><SidebarTrigger /><span className="text-sm font-medium">Seller workspace</span><div className="ml-auto flex items-center gap-3"><SellerStatus status={loading ? "Loading" : profile?.status ?? "Not registered"} /><Button size="icon-sm" variant="ghost" aria-label="Refresh seller status" disabled={isValidating} onClick={() => void mutate()}><RefreshCw className={isValidating ? "animate-spin" : ""} /></Button></div></header><main className="mx-auto w-full max-w-7xl p-4 md:p-8 lg:p-10">{children}</main></SidebarInset></SidebarProvider></SellerContext.Provider></SellerSessionContext.Provider>;
}
// Keep this guard inside page segments so the layout never drops route children.
export function SellerSession({ children }: { children: ReactNode }) {
  const session = useContext(SellerSessionContext);
  if (!session) throw new Error("Seller session context is missing.");
  if (session.unauthorized) return null;
  if (session.error) return <SellerError error={session.error} retry={session.retry} />;
  if (session.loading) return <SellerLoading />;
  return children;
}
export function SellerApproval({ children }: { children: ReactNode }) {
  const { profile } = useSeller();
  if (profile?.status === "active") return children;
  return <div className="rounded-2xl border bg-card p-8"><h1 className="mt-0">{profile ? "Your store status" : "Let’s set up your store"}</h1><p className="mb-5 max-w-xl leading-7 text-muted-foreground">{profile?.status === "pending" ? "Your seller application is under review. You can prepare files in your library while you wait. Product tools will become available once your store is approved." : profile ? "Your store is not currently active. Product changes are unavailable. Check your profile for the current status." : "Register your store to start creating products. Your account can continue buying and preparing files in the meantime."}</p><Button asChild><Link href="/seller/profile">View store profile</Link></Button><Button asChild variant="ghost" className="ml-2"><Link href="/seller/assets">Open file library</Link></Button></div>;
}
