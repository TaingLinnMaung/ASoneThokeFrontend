"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { useSWRConfig } from "swr";
import type { ApiError } from "@/app/lib/auth-types";

const fields = {
  name: { label: "Full name", type: "text", autoComplete: "name" },
  email: { label: "Email address", type: "email", autoComplete: "email" },
  password: { label: "Password", type: "password", autoComplete: "current-password" },
  password_confirmation: { label: "Confirm password", type: "password", autoComplete: "new-password" },
} as const;

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { unload } = useSWRConfig();
  const [error, setError] = useState<ApiError>({});
  const [pending, setPending] = useState(false);
  const registering = mode === "register";
  const fieldNames = registering
    ? (["name", "email", "password", "password_confirmation"] as const)
    : (["email", "password"] as const);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    setError({});

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (response.ok) {
        if (!registering) unload({ revalidate: false });
        router.replace(registering ? "/login?registered=1" : "/account");
        router.refresh();
        return;
      }

      setError(await response.json());
    } catch {
      setError({ message: "Unable to reach the account service. Try again." });
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <form onSubmit={submit} className="form-stack">
        {fieldNames.map((name) => {
          const field = fields[name];
          const fieldError = error.errors?.[name]?.[0];

          return (
            <div className="field" key={name}>
              <Label htmlFor={name}>{field.label}</Label>
              <Input
                id={name}
                name={name}
                type={field.type}
                autoComplete={registering && name === "password" ? "new-password" : field.autoComplete}
                minLength={registering && field.type === "password" ? 8 : undefined}
                aria-invalid={Boolean(fieldError)}
                aria-describedby={fieldError ? `${name}-error` : undefined}
                required
              />
              {fieldError && <p className="error" id={`${name}-error`}>{fieldError}</p>}
            </div>
          );
        })}
        {error.message && <Alert variant="destructive"><AlertDescription>{error.message}</AlertDescription></Alert>}
        <Button type="submit" disabled={pending}>
          {pending ? (registering ? "Creating account…" : "Signing in…")
            : (registering ? "Create account" : "Sign in")}
        </Button>
      </form>
      <p className="form-footer">
        {registering ? "Already have an account? " : "New to ASoneThoke? "}
        <Link href={registering ? "/login" : "/register"}>
          {registering ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </>
  );
}
