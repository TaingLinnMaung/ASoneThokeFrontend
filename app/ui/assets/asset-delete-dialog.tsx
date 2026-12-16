import { sellerError } from "@/app/lib/seller-workspace-api";
import type { OwnedAsset } from "@/app/lib/seller-workspace-types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

export function AssetDeleteDialog({
  asset,
  busy,
  actionError,
  close,
  remove,
}: {
  asset?: OwnedAsset;
  busy: boolean;
  actionError: unknown;
  close: () => void;
  remove: () => void;
}) {
  return (
    <Dialog
      open={!!asset}
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
    >
      <DialogContent showCloseButton={!busy}>
        <DialogHeader>
          <DialogTitle>Delete this file?</DialogTitle>
          <DialogDescription className="break-all">
            {asset?.original_name} will become unavailable. Storage cleanup may take a few minutes.
            This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        {actionError ? (
          <p role="alert" className="text-sm text-destructive">
            {sellerError(actionError)}
          </p>
        ) : null}
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => close()}>
            Keep file
          </Button>
          <Button variant="destructive" disabled={busy} onClick={() => void remove()}>
            {busy ? "Deleting…" : "Delete file"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
