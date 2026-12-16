import { resource } from "@/app/lib/api/schemas/common";
import { productContent } from "@/app/lib/api/schemas/product";
import { type FormEvent, useState } from "react";
import { SellerError } from "@/app/ui/seller-shared";
import { workspaceMutation } from "@/app/lib/seller-workspace-api";
import type { ProductContent } from "@/app/lib/seller-workspace-types";
import { useSignInRedirect } from "@/app/ui/use-sign-in-redirect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

export function ProductContentEditor({
  productId,
  asset,
  close,
  changed,
}: {
  productId: number;
  asset: ProductContent;
  close: () => void;
  changed: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  useSignInRedirect(error);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(undefined);
    try {
      await workspaceMutation(
        `seller/products/${productId}/assets/${asset.id}`,
        "PATCH",
        resource(productContent),
        {
          title: form.get("title"),
          sort_order: Number(form.get("sort_order")),
          is_preview: form.has("is_preview"),
        },
      );
      changed();
      close();
    } catch (problem) {
      setError(problem);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
    >
      <DialogContent showCloseButton={!busy}>
        <DialogHeader>
          <DialogTitle>Edit content details</DialogTitle>
          <DialogDescription>
            Preview content becomes publicly accessible when the product is published.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="field">
            <Label htmlFor="edit-content-title">Title</Label>
            <Input
              id="edit-content-title"
              name="title"
              defaultValue={asset.title}
              required
              maxLength={255}
            />
          </div>
          <div className="field">
            <Label htmlFor="edit-content-order">Display order</Label>
            <Input
              id="edit-content-order"
              name="sort_order"
              type="number"
              min={0}
              max={2147483647}
              defaultValue={asset.sort_order}
              required
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="is_preview"
              defaultChecked={asset.is_preview}
              className="size-4 accent-primary"
            />
            Public preview
          </label>
          <SellerError error={error} />
          <DialogFooter>
            <Button variant="outline" type="button" disabled={busy} onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save content details"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
