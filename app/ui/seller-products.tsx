"use client";
import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Plus, Package, ArrowUpRight, Search, RefreshCw } from "lucide-react";
import { SellerHeading, SellerStatus, SellerError, SellerEmpty, SellerLoading } from "@/app/ui/seller-shared";
import { SellerApproval } from "@/app/ui/seller-shell";
import { ListPagination } from "@/app/ui/admin-shared";
import { workspaceList, workspaceUrl } from "@/app/lib/seller-workspace-api";
import type { SellerProduct } from "@/app/lib/seller-workspace-types";
import { useSignInRedirect } from "@/app/ui/use-sign-in-redirect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
function ProductList() {
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const list = useSWR(workspaceUrl(`seller/products?page=${page}`), workspaceList<SellerProduct>);
  useSignInRedirect(list.error);
  const rows = list.data?.data.filter((product) => product.title.toLowerCase().includes(query.toLowerCase()) && (status === "all" || product.status === status));
  return <><SellerHeading title="Your products" description="Turn your knowledge and creations into a collection worth sharing." action={<Button asChild><Link href="/seller/products/new"><Plus />Create product</Link></Button>} />
    <section className="overflow-hidden rounded-xl border bg-card"><div className="flex flex-wrap items-end gap-4 border-b p-5"><div className="min-w-48 flex-1"><Label htmlFor="product-search" className="mb-2">Find a product on this page</Label><div className="relative"><Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" /><Input id="product-search" placeholder="Search product titles…" className="pl-9" value={query} onChange={(event) => setQuery(event.target.value)} /></div></div><div><Label htmlFor="product-status" className="mb-2">Status on this page</Label><NativeSelect id="product-status" value={status} onChange={(event) => setStatus(event.target.value)}>{["all", "draft", "published", "archived"].map((item) => <NativeSelectOption key={item} value={item}>{item === "all" ? "All products" : item.charAt(0).toUpperCase() + item.slice(1)}</NativeSelectOption>)}</NativeSelect></div><Button variant="outline" size="icon" aria-label="Refresh products" disabled={list.isValidating} onClick={() => void list.mutate()}><RefreshCw /></Button></div>
      {list.error ? <div className="p-5"><SellerError error={list.error} retry={() => void list.mutate()} /></div> : !list.data ? <div className="p-5"><SellerLoading /></div> : !rows?.length ? <SellerEmpty title={list.data.meta.total ? "No matching products on this page" : "Make room for your first idea"}><p>{list.data.meta.total ? "Try another title, status, or page." : "Create a draft, add your content, and publish when you’re ready."}</p>{!list.data.meta.total && <Button asChild className="mt-4"><Link href="/seller/products/new"><Plus />Create your first product</Link></Button>}</SellerEmpty> : <div className="divide-y">{rows.map((product) => <div key={product.id} className="flex flex-wrap items-center gap-4 p-5"><span className="rounded-xl bg-secondary p-4 text-primary"><Package className="size-6" /></span><div className="min-w-0 flex-1"><Link href={`/seller/products/${product.id}`} className="break-words text-sm font-semibold hover:text-primary">{product.title}</Link><p className="mt-1 text-xs text-muted-foreground">{product.category.name} · Free</p>{product.blocked_at && <p className="mt-1 text-xs text-destructive">Unavailable while under moderation.</p>}</div><SellerStatus status={product.blocked_at ? "blocked" : product.status} /><Button asChild variant="outline" size="sm"><Link href={`/seller/products/${product.id}`}>Manage<ArrowUpRight /></Link></Button></div>)}</div>}
      {list.data && <ListPagination meta={list.data.meta} busy={list.isValidating} onPage={setPage} />}
    </section></>;
}
export function SellerProducts() { return <SellerApproval><ProductList /></SellerApproval>; }
