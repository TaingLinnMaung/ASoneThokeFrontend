"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { useSWRConfig } from "swr";
import { ApiRequestError, apiErrorMessage, type ApiError } from "@/app/lib/api/errors";
import { request } from "@/app/lib/api/response";
import { empty, resource } from "@/app/lib/api/schemas/common";
import { user } from "@/app/lib/api/schemas/auth";
import { jsonMutation } from "@/app/lib/client-api";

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
      if (registering) {
        await request("/api/auth/register", resource(user), jsonMutation("POST", body));
      } else {
        await request("/api/auth/login", empty, jsonMutation("POST", body));
        unload({ revalidate: false });
      }
      router.replace(registering ? "/login?registered=1" : "/account");
      router.refresh();
    } catch (problem) {
      if (problem instanceof ApiRequestError && (problem.problem.message || fieldNames.some(name => problem.problem.errors?.[name]?.[0]))) {
        setError(problem.problem);
      } else {
        setError({ message: apiErrorMessage(problem) });
      }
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
