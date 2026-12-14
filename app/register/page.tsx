import { Card } from "@/components/ui/card";
import type { Metadata } from "next";
import { AuthForm } from "@/app/ui/auth-form";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <main className="auth-shell">
      <Card className="panel auth-panel">
        <p className="brand">ASoneThoke</p>
        <h1>Create account</h1>
        <AuthForm mode="register" />
      </Card>
    </main>
  );
}
