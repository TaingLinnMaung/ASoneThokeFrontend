"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { NativeSelectOption } from "@/components/ui/native-select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";
import { accountKey, ApiRequestError, jsonMutation, requestData } from "@/app/lib/client-api";
import { useSignInRedirect } from "@/app/ui/use-sign-in-redirect";
import { type ApiError, roles, type User, type UserRole } from "@/app/lib/auth-types";

export function SignOutButton() {
  const router = useRouter();
  const { unload } = useSWRConfig();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    setPending(true);
    setError("");

    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        const problem: ApiError = await response.json();
        setError(problem.message ?? "Unable to sign out. Try again.");
        return;
      }

      unload({ revalidate: false });
      router.replace("/login");
      router.refresh();
    } catch {
      setError("Unable to reach the account service. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="account-action">
      <Button variant="outline" type="button" onClick={signOut} disabled={pending}>
        {pending ? "Signing out…" : "Sign out"}
      </Button>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    </div>
  );
}

export function RoleForm({ currentUserId }: { currentUserId: number }) {
  const { mutate } = useSWRConfig();
  const { trigger, error, isMutating } = useSWRMutation(
    "/api/users/role",
    (_, { arg }: { arg: { userId: string; role: UserRole } }) =>
      requestData<User>(`/api/users/${encodeURIComponent(arg.userId)}/role`, jsonMutation("PATCH", { role: arg.role })),
    { revalidate: false },
  );
  const [updated, setUpdated] = useState<User>();
  const unauthorized = useSignInRedirect(error);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isMutating) return;

    const form = new FormData(event.currentTarget);
    setUpdated(undefined);

    try {
      const user = await trigger({
        userId: String(form.get("userId")),
        role: form.get("role") as UserRole,
      });
      setUpdated(user);
      if (user.id === currentUserId) void mutate(accountKey);
    } catch (problem) {
      if (problem instanceof ApiRequestError && problem.status === 403) void mutate(accountKey);
    }
  }

  if (unauthorized) return null;

  const errorMessage = error instanceof ApiRequestError
    ? error.problem.errors?.role?.[0] ?? error.problem.message ?? "Unable to update the role."
    : "Unable to reach the account service. Try again.";

  return (
    <form className="form-stack role-form" onSubmit={submit}>
      <div className="field">
        <Label htmlFor="target-user">User ID</Label>
        <Input id="target-user" name="userId" inputMode="numeric" pattern="[1-9][0-9]*" required />
      </div>
      <div className="field">
        <Label htmlFor="target-role">Role</Label>
        <NativeSelect id="target-role" name="role">
          {roles.map((role) => <NativeSelectOption value={role} key={role}>{role}</NativeSelectOption>)}
        </NativeSelect>
      </div>
      <Button type="submit" disabled={isMutating}>
        {isMutating ? "Updating…" : "Update role"}
      </Button>
      {error && <Alert variant="destructive"><AlertDescription>{errorMessage}</AlertDescription></Alert>}
      {updated && <p className="notice" role="status">{updated.name} now has the {updated.role} role.</p>}
    </form>
  );
}
