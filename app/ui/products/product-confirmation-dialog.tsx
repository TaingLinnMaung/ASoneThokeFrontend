import { SellerError } from "@/app/ui/seller-shared";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import type { ProductConfirmation } from "./use-product-editor";

const messages = {
  publish: {
    title: "Publish this product?",
    description:
      "The product will be visible in the marketplace. Ready content cannot be removed after publishing.",
  },
  archive: {
    title: "Archive this product?",
    description: "New visitors will no longer see this product. Existing users retain access.",
  },
};
export function ProductConfirmationDialog({
  confirmation,
  close,
  confirm,
  busy,
  error,
}: {
  confirmation?: ProductConfirmation;
  close: () => void;
  confirm: () => void;
  busy: boolean;
  error: unknown;
}) {
  const { title, description } =
    confirmation && confirmation.action !== "delete"
      ? messages[confirmation.action]
      : {
          title: "Remove this content?",
          description: `“${confirmation?.asset.title ?? ""}” will be permanently removed.`,
        };
  return (
    <Dialog
      open={!!confirmation}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent showCloseButton={!busy}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <SellerError error={error} />
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => close()}>
            Cancel
          </Button>
          <Button
            variant={confirmation?.action === "delete" ? "destructive" : "default"}
            disabled={busy}
            onClick={() => void confirm()}
          >
            {busy ? "Working…" : "Confirm"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
