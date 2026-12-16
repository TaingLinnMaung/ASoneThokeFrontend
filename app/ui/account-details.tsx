"use client";
import { user as userSchema } from "@/app/lib/api/schemas/auth";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import Link from "next/link";
import useSWR from "swr";
import { accountKey, requestData } from "@/app/lib/client-api";
import { RoleForm, SignOutButton } from "@/app/ui/account-controls";
import { useSignInRedirect } from "@/app/ui/use-sign-in-redirect";

export function AccountDetails() {
  const { data: user, error, isValidating, mutate } = useSWR(accountKey, (url) => requestData(url, userSchema));
  const unauthorized = useSignInRedirect(error);

  if (unauthorized) return null;
  if (error) {
    return (
      <Card className="panel">
        <Alert variant="destructive"><AlertDescription>The account service is temporarily unavailable.</AlertDescription></Alert>
        <Button variant="outline" type="button" disabled={isValidating} onClick={() => void mutate(undefined, { revalidate: true, throwOnError: false })}>
          Try again
        </Button>
      </Card>
    );
  }
  if (!user) return <p className="loading" role="status">Loading account…</p>;

  return (
    <>
      <Card className="panel account-panel" aria-label="Profile">
        <dl className="profile-list">
          <div><dt>Name</dt><dd>{user.name}</dd></div>
          <div><dt>Email</dt><dd>{user.email}</dd></div>
          <div><dt>Role</dt><dd><Badge variant="secondary">{user.role}</Badge></dd></div>
        </dl>
        <Button asChild className="w-fit"><Link href="/seller">Seller workspace</Link></Button>
        {(user.role === "admin" || user.role === "super-admin") && (
          <Button asChild variant="outline" className="w-fit"><Link href="/admin">Admin dashboard</Link></Button>
        )}
        <SignOutButton />
      </Card>
      {user.role === "super-admin" && (
        <Card className="panel account-panel">
          <h2>Manage user roles</h2>
          <RoleForm currentUserId={user.id} />
        </Card>
      )}
    </>
  );
}
