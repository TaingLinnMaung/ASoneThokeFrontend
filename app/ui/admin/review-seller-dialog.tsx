import { sellerProfile } from "@/app/lib/api/schemas/seller";
import { resource } from "@/app/lib/api/schemas/common";
import { useState, type FormEvent } from "react";
import type { AdminSeller, SellerStatus } from "@/app/lib/admin-types";
import { useSignInRedirect } from "@/app/ui/use-sign-in-redirect";
import { adminError, adminUpdate } from "@/app/lib/admin-api";
import { joinedDate, StatusBadge } from "@/app/ui/admin-shared";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function ReviewSeller({
  seller,
  close,
  saved,
}: {
  seller: AdminSeller;
  close: () => void;
  saved: () => Promise<void>;
}) {
  const [status, setStatus] = useState<SellerStatus>(
    seller.status === "pending" ? "active" : seller.status,
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>();
  useSignInRedirect(error);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const reason = String(new FormData(event.currentTarget).get("reason")).trim();
    setPending(true);
    setError(undefined);
    try {
      await adminUpdate(`/api/admin/seller-profiles/${seller.id}/status`, resource(sellerProfile), {
        status,
        reason,
      });
      await saved();
      close();
    } catch (problem) {
      setError(problem);
    } finally {
      setPending(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) close();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Review seller request</DialogTitle>
          <DialogDescription>
            Check the applicant’s details and record your decision.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 rounded-lg border bg-muted/30 p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="font-semibold">{seller.shop_name}</p>
            <StatusBadge status={seller.status} />
          </div>
          <dl className="grid gap-3 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">Applicant</dt>
              <dd className="mt-1 break-words">
                {seller.user.name} · {seller.user.email}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Submitted</dt>
              <dd className="mt-1">{joinedDate(seller.created_at)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">About the shop</dt>
              <dd className="mt-1 whitespace-pre-wrap break-words leading-relaxed">
                {seller.description}
              </dd>
            </div>
          </dl>
          {seller.user.status === "suspended" && (
            <p className="text-sm text-destructive">
              This applicant’s account is suspended. Seller approval will not restore their account
              access.
            </p>
          )}
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="seller-decision">Decision</Label>
            <NativeSelect
              id="seller-decision"
              value={status}
              onChange={(event) => setStatus(event.target.value as SellerStatus)}
              disabled={pending}
            >
              <NativeSelectOption value="active">Approve seller</NativeSelectOption>
              <NativeSelectOption value="reject">Reject request</NativeSelectOption>
              <NativeSelectOption value="suspend">Suspend seller</NativeSelectOption>
              <NativeSelectOption value="pending">Return to pending</NativeSelectOption>
            </NativeSelect>
          </div>
          <div className="space-y-2">
            <Label htmlFor="seller-reason">Reason for this decision</Label>
            <Textarea
              id="seller-reason"
              name="reason"
              placeholder="Explain what you verified or why this request needs action…"
              required
              maxLength={2000}
              disabled={pending}
            />
            <p className="text-xs text-muted-foreground">
              Your decision and reason will be saved in the review history.
            </p>
          </div>
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{adminError(error)}</AlertDescription>
            </Alert>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={pending} onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save decision"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
