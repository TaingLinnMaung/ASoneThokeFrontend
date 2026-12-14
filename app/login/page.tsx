import { Card } from "@/components/ui/card";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/app/ui/auth-form";

export const metadata: Metadata = { title: "Sign in" };

async function RegistrationStatus({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { registered } = await searchParams;

  return registered === "1" ? <p className="notice" role="status">Account created. Sign in to continue.</p> : null;
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="auth-shell">
      <Card className="panel auth-panel">
        <p className="brand">ASoneThoke</p>
        <h1>Sign in</h1>
        <Suspense>
          <RegistrationStatus searchParams={searchParams} />
        </Suspense>
        <AuthForm mode="login" />
      </Card>
    </main>
  );
}
