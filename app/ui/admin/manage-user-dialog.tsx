import { user as userSchema } from "@/app/lib/api/schemas/auth";
import { resource, empty } from "@/app/lib/api/schemas/common";
import { useState, type FormEvent } from "react";
import type { AdminUser } from "@/app/lib/admin-types";
import { roles, type UserRole } from "@/app/lib/auth-types";
import { useSignInRedirect } from "@/app/ui/use-sign-in-redirect";
import { adminError, adminUpdate } from "@/app/lib/admin-api";
import { useAdminUser } from "@/app/ui/admin-shell";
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
import { roleLabel } from "./role-label";

export function ManageUser({
  user,
  close,
  saved,
}: {
  user: AdminUser;
  close: () => void;
  saved: () => Promise<void>;
}) {
  const current = useAdminUser();
  const [action, setAction] = useState("role");
  const [role, setRole] = useState(user.role);
  const [status, setStatus] = useState(user.status);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>();
  useSignInRedirect(error);
  const self = user.id === current.id;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(undefined);
    try {
      if (action === "role")
        await adminUpdate(`/api/users/${user.id}/role`, resource(userSchema), { role });
      else
        await adminUpdate(`/api/admin/users/${user.id}/status`, empty, {
          status,
          reason: String(form.get("reason")).trim(),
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
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Manage user</DialogTitle>
          <DialogDescription>
            {user.name} · {user.email}
          </DialogDescription>
        </DialogHeader>
        {self ? (
          <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">
            You cannot demote or suspend your own super-admin account.
          </p>
        ) : (
          <form onSubmit={submit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="user-action">What would you like to change?</Label>
              <NativeSelect
                id="user-action"
                value={action}
                onChange={(event) => {
                  setAction(event.target.value);
                  setError(undefined);
                }}
                disabled={pending}
              >
                <NativeSelectOption value="role">Platform role</NativeSelectOption>
                <NativeSelectOption value="status">Account status</NativeSelectOption>
              </NativeSelect>
            </div>
            {action === "role" ? (
              <div className="space-y-2">
                <Label htmlFor="user-role">Platform role</Label>
                <NativeSelect
                  id="user-role"
                  value={role}
                  onChange={(event) => setRole(event.target.value as UserRole)}
                  disabled={pending}
                >
                  {roles.map((value) => (
                    <NativeSelectOption key={value} value={value}>
                      {roleLabel(value)}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Admins can review sellers and view users. Super admins can also manage roles and
                  account status.
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <Label htmlFor="user-status">Account status</Label>
                  <NativeSelect
                    id="user-status"
                    value={status}
                    onChange={(event) => setStatus(event.target.value as AdminUser["status"])}
                    disabled={pending}
                  >
                    <NativeSelectOption value="active">Active</NativeSelectOption>
                    <NativeSelectOption value="suspended">Suspended</NativeSelectOption>
                  </NativeSelect>
                  <p className="text-xs text-muted-foreground">
                    Suspended users cannot sign in or access marketplace content.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="user-reason">Reason for this change</Label>
                  <Textarea
                    name="reason"
                    id="user-reason"
                    required
                    maxLength={2000}
                    disabled={pending}
                    placeholder="Describe why this account’s access is changing…"
                  />
                </div>
              </>
            )}
            {error ? (
              <Alert variant="destructive">
                <AlertDescription>{adminError(error)}</AlertDescription>
              </Alert>
            ) : null}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={close} disabled={pending}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  pending || (action === "role" ? role === user.role : status === user.status)
                }
              >
                {pending ? "Saving…" : "Save change"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
