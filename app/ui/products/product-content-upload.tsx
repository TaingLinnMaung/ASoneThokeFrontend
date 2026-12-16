import { type FormEvent, useEffect, useRef, useState } from "react";
import { fileFormat, uploadOptions, validateAssetFile } from "@/app/lib/seller-workspace-rules";
import { useUploadRules } from "../use-upload-rules";
import { UploadCloud } from "lucide-react";
import { SellerError } from "@/app/ui/seller-shared";
import { workspaceUrl, uploadFile } from "@/app/lib/seller-workspace-api";
import { useSignInRedirect } from "@/app/ui/use-sign-in-redirect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ProductContentUpload({
  productId,
  changed,
}: {
  productId: number;
  changed: () => void;
}) {
  const rules = useUploadRules("product");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<unknown>();
  const fileInput = useRef<HTMLInputElement>(null);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  useSignInRedirect(error);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (active.current || !rules.formats) return;
    const form = event.currentTarget;
    const body = new FormData(form);
    const file = fileInput.current?.files?.[0];
    const problem = file ? validateAssetFile(file, rules.formats) : "Choose a file with content.";
    if (!file || problem) {
      setError(new Error(problem ?? "Choose a file."));
      return;
    }
    body.set("file", file);
    body.set("kind", fileFormat(file.name, rules.formats)?.type === "video" ? "video" : "file");
    body.set("is_preview", body.get("is_preview") ? "1" : "0");
    active.current = new AbortController();
    setBusy(true);
    setProgress(0);
    setError(undefined);
    try {
      await uploadFile(
        workspaceUrl(`seller/products/${productId}/assets`),
        "POST",
        body,
        {},
        active.current.signal,
        setProgress,
      );
      form.reset();
      changed();
    } catch (problem) {
      setError(problem);
      changed();
    } finally {
      setBusy(false);
      active.current = null;
    }
  }
  if (!rules.formats)
    return rules.error ? (
      <SellerError error={rules.error} retry={rules.retry} />
    ) : (
      <p role="status" className="p-5">
        Loading upload limits…
      </p>
    );
  const { accept, description } = uploadOptions(rules.formats);
  return (
    <form className="space-y-4 border-t bg-muted/20 p-5" onSubmit={submit}>
      <h3 className="text-sm font-semibold">Add product content</h3>
      <p className="text-xs leading-5 text-muted-foreground">{description}</p>
      <fieldset disabled={busy} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="field">
            <Label htmlFor="content-title">Content title</Label>
            <Input
              id="content-title"
              name="title"
              required
              maxLength={255}
              placeholder="e.g. Lesson one"
            />
          </div>
          <div className="field">
            <Label htmlFor="content-order">Display order</Label>
            <Input
              id="content-order"
              name="sort_order"
              type="number"
              min={0}
              max={2147483647}
              defaultValue={0}
              required
            />
          </div>
        </div>
        <div className="field">
          <Label htmlFor="content-file">File</Label>
          <Input
            ref={fileInput}
            id="content-file"
            name="file"
            type="file"
            accept={accept}
            required
          />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="is_preview" className="size-4 accent-primary" />
          Allow anyone to preview this content when published
        </label>
      </fieldset>
      <SellerError error={error} />
      {busy && (
        <div role="status">
          <p className="mb-2 text-xs text-muted-foreground">
            {progress === 100 ? "Upload sent. Waiting for the server…" : `Uploading… ${progress}%`}
          </p>
          <progress
            value={progress}
            max={100}
            aria-label="Product content upload progress"
            className="h-2 w-full accent-primary"
          />
        </div>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={busy} variant="secondary">
          <UploadCloud />
          {busy ? "Uploading…" : "Upload content"}
        </Button>
        {busy && (
          <Button type="button" variant="outline" onClick={() => active.current?.abort()}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
