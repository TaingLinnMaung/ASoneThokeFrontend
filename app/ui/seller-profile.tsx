"use client";
import { sellerProfile } from "@/app/lib/api/schemas/seller";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { type FormEvent, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import useSWRMutation from "swr/mutation";
import { ApiRequestError, jsonMutation, requestData } from "@/app/lib/client-api";
import type { SellerRegistration } from "@/app/lib/seller-types";
import { useSignInRedirect } from "@/app/ui/use-sign-in-redirect";

const profileKey = "/api/seller/profile";
const serviceError = "The seller profile service is temporarily unavailable.";

export function SellerProfileScreen() {
  const { data: profile, error: loadError, isValidating, mutate } = useSWR(
    profileKey,
    (path) => requestData(path, sellerProfile, undefined, { allowMissing: true }),
  );
  const { trigger, error: registrationError, isMutating, reset } = useSWRMutation(
    profileKey,
    (_, { arg }: { arg: SellerRegistration }) =>
      requestData("/api/seller/register", sellerProfile, jsonMutation("POST", arg)),
    { populateCache: true, revalidate: false },
  );
  const [recovering, setRecovering] = useState(false);
  const [fields, setFields] = useState<SellerRegistration>({ shop_name: "", description: "" });
  const lookupUnauthorized = useSignInRedirect(loadError);
  const submitUnauthorized = useSignInRedirect(registrationError);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isMutating || recovering) return;

    try {
      await trigger(fields);
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 409) {
        setRecovering(true);
        reset();
        try {
          await mutate(undefined, { revalidate: true, throwOnError: false });
        } finally {
          setRecovering(false);
        }
      }
    }
  }

  if (lookupUnauthorized || submitUnauthorized) return null;
  if (loadError) {
    return (
      <Card className="panel">
        <Alert variant="destructive"><AlertDescription>
          {loadError instanceof ApiRequestError && loadError.status !== 502 ? loadError.message : serviceError}
        </AlertDescription></Alert>
        <Button variant="outline" type="button" disabled={isValidating} onClick={() => void mutate(undefined, { revalidate: true, throwOnError: false })}>
          Try again
        </Button>
      </Card>
    );
  }
  if (profile === undefined || recovering) return <p className="loading" role="status">Loading seller profile…</p>;
  if (profile) {
    return (
      <Card className="panel">
        <h2 className="break-words">{profile.shop_name}</h2>
        <p className="text-sm leading-6 text-muted-foreground">{profile.status === "active"
          ? "Your store is approved. You can create products, organize content, and publish to the marketplace."
          : profile.status === "pending" ? "Your application is being reviewed. This page refreshes your status automatically. You can prepare files in your library while you wait."
          : profile.status === "suspend" ? "Your seller access is currently suspended. Product management is unavailable until your store is reactivated."
          : "Your seller application was not approved. Product management is unavailable for this store."}</p>
        <dl className="profile-list">
          <div><dt>Status</dt><dd><Badge variant="secondary">{profile.status}</Badge></dd></div>
          <div><dt>Description</dt><dd className="whitespace-pre-wrap">{profile.description}</dd></div>
        </dl>
        <Button asChild className="w-fit" variant="outline"><Link href={profile.status === "active" ? "/seller/products" : "/seller/assets"}>{profile.status === "active" ? "Manage products" : "Open file library"}</Link></Button>
      </Card>
    );
  }

  const problem = registrationError instanceof ApiRequestError ? registrationError.problem : undefined;
  const shopError = problem?.errors?.shop_name?.join(" ");
  const descriptionError = problem?.errors?.description?.join(" ");
  const temporaryError = registrationError && (!(registrationError instanceof ApiRequestError) || registrationError.status === 502);
  const message = temporaryError ? serviceError : problem?.message ?? (registrationError && !shopError && !descriptionError ? serviceError : undefined);

  return (
    <Card className="panel">
      <h2>Register as a seller</h2>
      <form className="form-stack" onSubmit={submit} noValidate>
        <div className="field">
          <Label htmlFor="shop-name">Shop name</Label>
          <Input id="shop-name" name="shop_name" required maxLength={255} value={fields.shop_name}
            onChange={(event) => setFields({ ...fields, shop_name: event.target.value })}
            aria-invalid={Boolean(shopError)} aria-describedby={shopError ? "shop-name-error" : undefined} />
          {shopError && <p className="error" id="shop-name-error">{shopError}</p>}
        </div>
        <div className="field">
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" name="description" required rows={4} value={fields.description}
            onChange={(event) => setFields({ ...fields, description: event.target.value })}
            aria-invalid={Boolean(descriptionError)} aria-describedby={descriptionError ? "description-error" : undefined} />
          {descriptionError && <p className="error" id="description-error">{descriptionError}</p>}
        </div>
        {message && ((!shopError && !descriptionError) || temporaryError) && <Alert variant="destructive"><AlertDescription>{message}</AlertDescription></Alert>}
        <Button type="submit" disabled={isMutating}>
          {isMutating ? "Registering…" : temporaryError ? "Try again" : "Register as seller"}
        </Button>
      </form>
    </Card>
  );
}
