import type { Metadata } from "next";
import { AccountDetails } from "@/app/ui/account-details";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <main className="account-shell">
      <p className="brand">ASoneThoke</p>
      <h1>Account</h1>
      <AccountDetails />
    </main>
  );
}
