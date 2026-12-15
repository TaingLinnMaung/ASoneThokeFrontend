"use client";
import { type FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR, { useSWRConfig } from "swr";
import { ArrowLeft, Save, UploadCloud, FileText, Eye, Pencil, Trash2, CheckCircle2 } from "lucide-react";
import { SellerApproval } from "@/app/ui/seller-shell";
import { SellerHeading, SellerStatus, SellerError, SellerLoading, SellerEmpty } from "@/app/ui/seller-shared";
import { SellerAssetViewer, type PreviewFile } from "@/app/ui/seller-asset-viewer";
import { workspaceData, workspaceMutation, workspaceUrl, uploadFile } from "@/app/lib/seller-workspace-api";
import { formatBytes } from "@/app/lib/seller-workspace-rules";
import type { Category, ProductContent, SellerProduct } from "@/app/lib/seller-workspace-types";
import { useSignInRedirect } from "@/app/ui/use-sign-in-redirect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

function ProductForm({ product, saved }: { product?: SellerProduct; saved: (product: SellerProduct) => void }) {
  const categories = useSWR(workspaceUrl("categories"), workspaceData<Category[]>);
  const [title, setTitle] = useState(product?.title ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!product);
  const [category, setCategory] = useState(product?.category.id.toString() ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  useSignInRedirect(error || categories.error);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    setBusy(true); setError(undefined); setNotice("");
    try { const result = await workspaceMutation<{ data: SellerProduct }>(product ? `seller/products/${product.id}` : "seller/products", product ? "PATCH" : "POST", { title, slug, description, category_id: Number(category), price_mmk: 0 }); saved(result.data); setNotice("Product details saved."); }
    catch (problem) { setError(problem); } finally { setBusy(false); }
  }
  return <form onSubmit={save} className="space-y-5 rounded-xl border bg-card p-5 md:p-6"><h2 className="text-base">Product details</h2><div className="field"><Label htmlFor="product-title">Title</Label><Input id="product-title" required maxLength={255} value={title} placeholder="e.g. A beginner’s guide to photography" onChange={(event) => { setTitle(event.target.value); if (!slugTouched) setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")); }} /></div><div className="grid gap-5 sm:grid-cols-2"><div className="field"><Label htmlFor="product-slug">Product slug</Label><Input id="product-slug" required maxLength={255} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug} onChange={(event) => { setSlugTouched(true); setSlug(event.target.value); }} aria-describedby="slug-help" /><p id="slug-help" className="text-xs text-muted-foreground">Lowercase English letters, numbers, and hyphens.</p></div><div className="field"><Label htmlFor="product-category">Category</Label><NativeSelect id="product-category" required value={category} onChange={(event) => setCategory(event.target.value)}><NativeSelectOption value="">Choose a category</NativeSelectOption>{categories.data?.map((item) => <NativeSelectOption key={item.id} value={item.id}>{item.name}</NativeSelectOption>)}</NativeSelect>{categories.data?.length === 0 && <p className="text-xs text-muted-foreground">No categories are available yet. A category must be enabled before you can create a product.</p>}</div></div><div className="field"><Label htmlFor="product-description">Description</Label><Textarea id="product-description" rows={6} maxLength={50000} value={description} placeholder="What will people learn or receive? Who is this for?" onChange={(event) => setDescription(event.target.value)} /></div><div className="flex items-center justify-between rounded-lg bg-muted/60 p-4"><div><p className="text-sm font-medium">Price</p><p className="mt-1 text-xs text-muted-foreground">Paid checkout is not available yet.</p></div><span className="font-semibold">Free · 0 MMK</span></div><SellerError error={categories.error} retry={() => void categories.mutate()} /><SellerError error={error} />{notice && <p role="status" className="text-sm text-primary">{notice}</p>}<Button type="submit" disabled={busy || !categories.data?.length}><Save />{busy ? "Saving…" : product ? "Save details" : "Create draft"}</Button></form>;
}
function ContentUpload({ productId, changed }: { productId: number; changed: () => void }) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<unknown>();
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  useSignInRedirect(error);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (active.current) return;
    const form = event.currentTarget;
    const body = new FormData(form);
    const file = body.get("file");
    if (!(file instanceof File) || !file.size) { setError(new Error("Choose a PDF or MP4 file with content.")); return; }
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "mp4"].includes(extension ?? "")) { setError(new Error("Product content must be a PDF or MP4 file.")); return; }
    const max = extension === "mp4" ? 250 : 25;
    if (file.size > max * 1024 * 1024) { setError(new Error(`Choose a file smaller than ${max} MB.`)); return; }
    body.set("kind", extension === "mp4" ? "video" : "file");
    body.set("is_preview", body.get("is_preview") ? "1" : "0");
    active.current = new AbortController(); setBusy(true); setProgress(0); setError(undefined);
    try { await uploadFile(workspaceUrl(`seller/products/${productId}/assets`), "POST", body, {}, active.current.signal, setProgress); form.reset(); changed(); }
    catch (problem) { setError(problem); changed(); }
    finally { setBusy(false); active.current = null; }
  }
  return <form className="space-y-4 border-t bg-muted/20 p-5" onSubmit={submit}><h3 className="text-sm font-semibold">Add product content</h3><p className="text-xs leading-5 text-muted-foreground">Upload a PDF (up to 25 MB) or MP4 (up to 250 MB). Files are ready after upload and basic checks.</p><fieldset disabled={busy} className="grid gap-4"><div className="grid gap-4 sm:grid-cols-2"><div className="field"><Label htmlFor="content-title">Content title</Label><Input id="content-title" name="title" required maxLength={255} placeholder="e.g. Lesson one" /></div><div className="field"><Label htmlFor="content-order">Display order</Label><Input id="content-order" name="sort_order" type="number" min={0} max={2147483647} defaultValue={0} required /></div></div><div className="field"><Label htmlFor="content-file">File</Label><Input id="content-file" name="file" type="file" accept=".pdf,.mp4" required /></div><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_preview" className="size-4 accent-primary" />Allow anyone to preview this content when published</label></fieldset><SellerError error={error} />{busy && <div role="status"><p className="mb-2 text-xs text-muted-foreground">{progress === 100 ? "Upload sent. Waiting for the server…" : `Uploading… ${progress}%`}</p><progress value={progress} max={100} aria-label="Product content upload progress" className="h-2 w-full accent-primary" /></div>}<div className="flex gap-2"><Button type="submit" disabled={busy} variant="secondary"><UploadCloud />{busy ? "Uploading…" : "Upload content"}</Button>{busy && <Button type="button" variant="outline" onClick={() => active.current?.abort()}>Cancel</Button>}</div></form>;
}
function ContentDetails({ productId, asset, close, changed }: { productId: number; asset: ProductContent; close: () => void; changed: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  useSignInRedirect(error);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    const form = new FormData(event.currentTarget); setBusy(true); setError(undefined);
    try { await workspaceMutation(`seller/products/${productId}/assets/${asset.id}`, "PATCH", { title: form.get("title"), sort_order: Number(form.get("sort_order")), is_preview: form.has("is_preview") }); changed(); close(); }
    catch (problem) { setError(problem); } finally { setBusy(false); }
  }
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) close(); }}><DialogContent showCloseButton={!busy}><DialogHeader><DialogTitle>Edit content details</DialogTitle><DialogDescription>Preview content becomes publicly accessible when the product is published.</DialogDescription></DialogHeader><form onSubmit={submit} className="space-y-4"><div className="field"><Label htmlFor="edit-content-title">Title</Label><Input id="edit-content-title" name="title" defaultValue={asset.title} required maxLength={255} /></div><div className="field"><Label htmlFor="edit-content-order">Display order</Label><Input id="edit-content-order" name="sort_order" type="number" min={0} max={2147483647} defaultValue={asset.sort_order} required /></div><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_preview" defaultChecked={asset.is_preview} className="size-4 accent-primary" />Public preview</label><SellerError error={error} /><DialogFooter><Button variant="outline" type="button" disabled={busy} onClick={close}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save content details"}</Button></DialogFooter></form></DialogContent></Dialog>;
}
function ExistingProduct({ productId }: { productId: string }) {
  const list = useSWR(workspaceUrl(`seller/products/${productId}`), workspaceData<SellerProduct>, { refreshInterval: (data) => data?.assets?.some((asset) => asset.status === "pending") ? 5000 : 0 });
  const { mutate } = useSWRConfig();
  const [preview, setPreview] = useState<PreviewFile>();
  const [editing, setEditing] = useState<ProductContent>();
  const [confirmation, setConfirmation] = useState<{ action: "publish" | "archive" | "delete"; asset?: ProductContent }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const [notice, setNotice] = useState("");
  useSignInRedirect(list.error || error);
  function changed() { void mutate((key) => typeof key === "string" && key.startsWith(workspaceUrl("seller/products"))); }
  async function confirm() {
    if (!confirmation || busy) return;
    setBusy(true); setError(undefined);
    try {
      await workspaceMutation(confirmation.action === "delete" ? `seller/products/${productId}/assets/${confirmation.asset!.id}` : `seller/products/${productId}/${confirmation.action}`, confirmation.action === "delete" ? "DELETE" : "POST");
      setNotice(confirmation.action === "publish" ? "Your product is published." : confirmation.action === "archive" ? "Your product has been archived." : "Content removed.");
      setConfirmation(undefined); changed();
    } catch (problem) { setError(problem); }
    finally { setBusy(false); }
  }
  if (list.error) return <SellerError error={list.error} retry={() => void list.mutate()} />;
  if (!list.data) return <SellerLoading />;
  const product = list.data;
  const assets = product.assets ?? [];
  const publishable = assets.length > 0 && assets.every((asset) => asset.status === "ready") && assets.some((asset) => !asset.is_preview) && !product.blocked_at;
  return <><Link href="/seller/products" className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="size-4" />All products</Link><SellerHeading title={product.title} description="Shape your product, organize its content, and choose when it goes live." action={<SellerStatus status={product.status} />} />{notice && <p role="status" className="mb-5 rounded-lg bg-secondary p-3 text-sm text-secondary-foreground">{notice}</p>}
    <div className="grid items-start gap-6 xl:grid-cols-[1fr_18rem]"><div className="min-w-0 space-y-6"><ProductForm key={product.id} product={product} saved={changed} /><section className="overflow-hidden rounded-xl border bg-card"><div className="border-b p-5"><h2 className="text-base">Product content</h2><p className="mt-1 text-xs text-muted-foreground">{assets.length} file{assets.length === 1 ? "" : "s"} · Ordered as shown to your audience</p></div>{!assets.length ? <SellerEmpty title="Give your product something to share">Add at least one non-preview file before publishing.</SellerEmpty> : <div className="divide-y">{assets.map((asset) => <div key={asset.id} className="flex flex-wrap items-center gap-3 p-5"><FileText className="size-5 shrink-0 text-primary" /><div className="min-w-0 flex-1"><p className="break-words text-sm font-medium">{asset.title}</p><p className="mt-1 text-xs text-muted-foreground">{formatBytes(asset.size_bytes)} · Order {asset.sort_order}{asset.is_preview ? " · Public preview" : " · Product access"}</p></div><SellerStatus status={asset.status} /><div className="flex gap-1"><Button variant="ghost" size="icon-sm" aria-label={`Preview ${asset.title}`} disabled={asset.status !== "ready"} onClick={() => setPreview({ id: asset.id, name: asset.title, mime: asset.mime_type, legacy: true })}><Eye /></Button><Button variant="ghost" size="icon-sm" aria-label={`Edit ${asset.title}`} onClick={() => setEditing(asset)}><Pencil /></Button><Button variant="ghost" size="icon-sm" aria-label={`Remove ${asset.title}`} disabled={product.status !== "draft" && asset.status === "ready"} onClick={() => { setError(undefined); setConfirmation({ action: "delete", asset }); }}><Trash2 /></Button></div></div>)}</div>}{product.status === "draft" ? <ContentUpload productId={product.id} changed={changed} /> : <p className="border-t p-5 text-xs leading-6 text-muted-foreground">Published content is preserved for your audience. Titles, ordering, and preview settings can still be edited.</p>}</section></div>
      <aside className="space-y-5 rounded-xl border bg-card p-5"><h2 className="text-base">Publishing checklist</h2>{[{ label: "Product details saved", done: true }, { label: "At least one content file", done: assets.length > 0 }, { label: "All content checks complete", done: assets.length > 0 && assets.every((asset) => asset.status === "ready") }, { label: "Non-preview content included", done: assets.some((asset) => asset.status === "ready" && !asset.is_preview) }].map((item) => <div key={item.label} className="flex gap-2 text-sm"><CheckCircle2 className={`size-4 shrink-0 ${item.done ? "text-emerald-600" : "text-muted-foreground/40"}`} /><span className="text-muted-foreground">{item.label}</span></div>)}<p className="text-xs leading-5 text-muted-foreground">Save any changes before publishing. Your product will be listed for free.</p><Button className="w-full" disabled={!publishable || product.status === "published"} onClick={() => { setError(undefined); setConfirmation({ action: "publish" }); }}>{product.status === "published" ? "Published" : "Publish product"}</Button>{product.status === "published" && <Button variant="outline" className="w-full" onClick={() => { setError(undefined); setConfirmation({ action: "archive" }); }}>Archive product</Button>}<p className="text-xs leading-5 text-muted-foreground">Archiving hides the product from new visitors. Existing access is retained.</p></aside></div>
    {preview && <SellerAssetViewer key={preview.id} file={preview} onClose={() => setPreview(undefined)} />}{editing && <ContentDetails key={editing.id} productId={product.id} asset={editing} close={() => setEditing(undefined)} changed={changed} />}
    <Dialog open={!!confirmation} onOpenChange={(open) => { if (!open && !busy) setConfirmation(undefined); }}><DialogContent showCloseButton={!busy}><DialogHeader><DialogTitle>{confirmation?.action === "publish" ? "Publish this product?" : confirmation?.action === "archive" ? "Archive this product?" : "Remove this content?"}</DialogTitle><DialogDescription>{confirmation?.action === "publish" ? "The product will be visible in the marketplace. Ready content cannot be removed after publishing." : confirmation?.action === "archive" ? "New visitors will no longer see this product. Existing users retain access." : `“${confirmation?.asset?.title}” will be permanently removed.`}</DialogDescription></DialogHeader><SellerError error={error} /><DialogFooter><Button variant="outline" disabled={busy} onClick={() => setConfirmation(undefined)}>Cancel</Button><Button variant={confirmation?.action === "delete" ? "destructive" : "default"} disabled={busy} onClick={() => void confirm()}>{busy ? "Working…" : "Confirm"}</Button></DialogFooter></DialogContent></Dialog>
  </>;
}
function NewProduct() {
  const router = useRouter();
  const { mutate } = useSWRConfig();
  return <><Link href="/seller/products" className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="size-4" />All products</Link><SellerHeading title="Create a product" description="Start with the essentials. You can add files and publish after saving your draft." /><div className="max-w-3xl"><ProductForm saved={(product) => { void mutate((key) => typeof key === "string" && key.startsWith(workspaceUrl("seller/products"))); router.push(`/seller/products/${product.id}`); }} /></div></>;
}
export function SellerProductEditor({ productId }: { productId?: string }) { return <SellerApproval>{productId ? <ExistingProduct productId={productId} /> : <NewProduct />}</SellerApproval>; }
