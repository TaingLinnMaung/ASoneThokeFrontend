"use client";
import { useEffect, useRef, useState } from "react";
import useSWR from "swr";
import { File as FileIcon, UploadCloud, FolderOpen, Search, RefreshCw, Trash2, Eye } from "lucide-react";
import { SellerHeading, SellerStatus, SellerError, SellerEmpty, SellerLoading } from "@/app/ui/seller-shared";
import { ListPagination } from "@/app/ui/admin-shared";
import { SellerAssetViewer, type PreviewFile } from "@/app/ui/seller-asset-viewer";
import { workspaceList, workspaceMutation, workspaceUrl, uploadFile, sellerError } from "@/app/lib/seller-workspace-api";
import { fileFormat, formatBytes, validateAssetFile } from "@/app/lib/seller-workspace-rules";
import type { OwnedAsset, UploadTicket } from "@/app/lib/seller-workspace-types";
import { ApiRequestError } from "@/app/lib/client-api";
import { useSignInRedirect } from "@/app/ui/use-sign-in-redirect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

function FileUploader({ onUploaded }: { onUploaded: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [ticket, setTicket] = useState<UploadTicket>();
  const [uploaded, setUploaded] = useState(false);
  const [phase, setPhase] = useState<"idle" | "preparing" | "uploading" | "completing">("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<unknown>();
  const [notice, setNotice] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const active = useRef<AbortController | null>(null);
  useSignInRedirect(error);
  useEffect(() => () => active.current?.abort(), []);
  const busy = phase !== "idle";
  useEffect(() => {
    if (!busy) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);
  function choose(value: File | undefined) {
    if (busy || !value) return;
    setError(undefined); setNotice(""); setTicket(undefined); setUploaded(false); setProgress(0);
    const problem = validateAssetFile(value);
    setFile(problem ? null : value);
    if (problem) setError(new Error(problem));
  }
  async function start() {
    if (!file || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setError(undefined); setNotice(""); setPhase("preparing");
    try {
      let current = ticket;
      let putFinished = uploaded;
      if (!current || new Date(current.upload.expires_at).getTime() <= Date.now()) {
        current = await workspaceMutation<UploadTicket>("assets/initiate", "POST", { filename: file.name, mime_type: fileFormat(file.name)!.mime, expected_size_bytes: file.size });
        setTicket(current); putFinished = false; setUploaded(false);
      }
      if (controller.signal.aborted) throw new Error("Upload cancelled. You can retry this file.");
      if (!putFinished) {
        setPhase("uploading");
        await uploadFile(current.upload.url, "PUT", file, current.upload.headers, controller.signal, setProgress);
        setUploaded(true);
      }
      if (controller.signal.aborted) throw new Error("Upload cancelled. Retry to finish processing.");
      setPhase("completing");
      await workspaceMutation(`assets/${current.data.id}/complete`, "POST");
      setNotice("Upload complete. Your file is ready.");
      setFile(null); setTicket(undefined); setUploaded(false); setProgress(0);
      if (input.current) input.current.value = "";
      onUploaded();
    } catch (problem) {
      if (problem instanceof ApiRequestError && [409, 422].includes(problem.status)) {
        setTicket(undefined); setUploaded(false);
      }
      setError(problem); onUploaded();
    }
    finally { setPhase("idle"); active.current = null; }
  }
  return <section className="mb-6 rounded-2xl border bg-card p-5 md:p-6"><div className="mb-4 flex items-center gap-3"><span className="rounded-xl bg-secondary p-2.5 text-primary"><UploadCloud className="size-5" /></span><div><h2 className="text-base">Add to your private library</h2><p className="mt-1 text-xs text-muted-foreground">Images, documents, audio, video, and ZIP archives</p></div></div>
    <div onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); if (event.dataTransfer.files.length > 1) { setError(new Error("Choose one file at a time.")); return; } choose(event.dataTransfer.files[0]); }} className="rounded-xl border-2 border-dashed bg-muted/30 px-5 py-7 text-center"><FolderOpen className="mx-auto mb-3 size-7 text-muted-foreground" /><p className="mb-2 text-sm font-medium">{file ? file.name : "Drop a file here, or choose one"}</p><p className="mb-4 text-xs text-muted-foreground">{file ? formatBytes(file.size) : "Files are private and checked before they become available."}</p><Input ref={input} id="library-file" type="file" accept=".jpg,.jpeg,.png,.webp,.txt,.pdf,.mp3,.mp4,.zip" className="hidden" disabled={busy} onChange={(event) => choose(event.target.files?.[0])} /><Button variant="outline" disabled={busy} onClick={() => input.current?.click()}>Choose file</Button></div>
    <p className="my-3 text-xs leading-5 text-muted-foreground">Images/TXT up to 5 MB · PDF 50 MB · MP3 30 MB · ZIP 100 MB · MP4 200 MB.</p>
    {busy && <div className="my-4" role="status"><div className="mb-2 flex justify-between text-sm"><span>{phase === "preparing" ? "Preparing upload…" : phase === "completing" ? "Finishing upload…" : "Uploading…"}</span>{phase === "uploading" && <span>{progress}%</span>}</div><progress aria-label="Upload progress" value={progress} max={100} className="h-2 w-full accent-primary" /></div>}
    <SellerError error={error} />{notice && <p role="status" className="mt-3 text-sm text-primary">{notice}</p>}
    <div className="mt-4 flex items-center gap-3"><Button disabled={!file || busy} onClick={() => void start()}><UploadCloud />{error && file ? "Retry upload" : "Upload file"}</Button>{busy && <Button variant="outline" onClick={() => active.current?.abort()}>Cancel</Button>}</div>
  </section>;
}
export function SellerAssets() {
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [preview, setPreview] = useState<PreviewFile>();
  const [deleting, setDeleting] = useState<OwnedAsset>();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<unknown>();
  const list = useSWR(workspaceUrl(`assets?page=${page}`), workspaceList<OwnedAsset>, { refreshInterval: (data) => data?.data.some((asset) => ["pending", "validating", "deleting"].includes(asset.status)) ? 5000 : 0 });
  useSignInRedirect(list.error || actionError);
  const rows = list.data?.data.filter((asset) => asset.original_name.toLowerCase().includes(query.toLowerCase()) && (status === "all" || asset.status === status));
  async function remove() {
    if (!deleting || busy) return;
    setBusy(true); setActionError(undefined);
    try { await workspaceMutation(`assets/${deleting.id}`, "DELETE"); setDeleting(undefined); await list.mutate(); }
    catch (error) { setActionError(error); }
    finally { setBusy(false); }
  }
  return <><SellerHeading title="File library" description="Prepare and manage your private files. Product content is uploaded separately from the product editor." action={<Button variant="outline" disabled={list.isValidating} onClick={() => void list.mutate()}><RefreshCw />Refresh</Button>} /><FileUploader onUploaded={() => void list.mutate()} />
    <section className="overflow-hidden rounded-xl border bg-card"><div className="flex flex-wrap items-end gap-4 border-b p-5"><div className="min-w-48 flex-1"><Label htmlFor="file-search" className="mb-2">Find a file on this page</Label><div className="relative"><Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" /><Input id="file-search" className="pl-9" placeholder="Search filenames…" value={query} onChange={(event) => setQuery(event.target.value)} /></div></div><div><Label htmlFor="file-status" className="mb-2">Status on this page</Label><NativeSelect id="file-status" value={status} onChange={(event) => setStatus(event.target.value)}>{["all", "ready", "pending", "validating", "rejected", "expired", "deleting", "deleted"].map((value) => <NativeSelectOption key={value} value={value}>{value === "all" ? "All statuses" : value.charAt(0).toUpperCase() + value.slice(1)}</NativeSelectOption>)}</NativeSelect></div></div>
      {list.error ? <div className="p-5"><SellerError error={list.error} retry={() => void list.mutate()} /></div> : !list.data ? <div className="p-5"><SellerLoading /></div> : !rows?.length ? <SellerEmpty title={list.data.meta.total ? "No matching files on this page" : "Your library is ready for its first file"}>{list.data.meta.total ? "Try another search, status, or page." : "Choose a file above to begin. You can check its progress here after uploading."}</SellerEmpty> : <div className="divide-y">{rows.map((asset) => <div key={asset.id} className="flex flex-wrap items-center gap-4 p-5"><span className="rounded-xl bg-secondary p-3 text-primary"><FileIcon className="size-5" /></span><div className="min-w-0 flex-1"><p className="break-all text-sm font-medium">{asset.original_name}</p><p className="mt-1 text-xs text-muted-foreground">{formatBytes(asset.size_bytes ?? asset.expected_size_bytes)} · {asset.type}</p>{asset.failure_reason && <p className="mt-2 text-xs text-destructive">{asset.failure_reason}</p>}{asset.status === "pending" && <p className="mt-2 text-xs text-muted-foreground">Waiting for upload completion. Unfinished uploads expire automatically.</p>}</div><SellerStatus status={asset.status} /><div className="flex gap-1"><Button size="icon-sm" variant="ghost" aria-label={`Open ${asset.original_name}`} disabled={asset.status !== "ready"} onClick={() => setPreview({ id: asset.id, name: asset.original_name, mime: asset.mime_type })}><Eye /></Button><Button size="icon-sm" variant="ghost" aria-label={`Delete ${asset.original_name}`} disabled={asset.status !== "ready"} onClick={() => { setActionError(undefined); setDeleting(asset); }}><Trash2 /></Button></div></div>)}</div>}
      {list.data && <ListPagination meta={list.data.meta} busy={list.isValidating} onPage={setPage} />}
    </section>
    {preview && <SellerAssetViewer key={preview.id} file={preview} onClose={() => setPreview(undefined)} />}
    <Dialog open={!!deleting} onOpenChange={(open) => { if (!open && !busy) setDeleting(undefined); }}><DialogContent showCloseButton={!busy}><DialogHeader><DialogTitle>Delete this file?</DialogTitle><DialogDescription className="break-all">{deleting?.original_name} will become unavailable. Storage cleanup may take a few minutes. This cannot be undone.</DialogDescription></DialogHeader>{actionError ? <p role="alert" className="text-sm text-destructive">{sellerError(actionError)}</p> : null}<DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDeleting(undefined)}>Keep file</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}>{busy ? "Deleting…" : "Delete file"}</Button></DialogFooter></DialogContent></Dialog>
  </>;
}
