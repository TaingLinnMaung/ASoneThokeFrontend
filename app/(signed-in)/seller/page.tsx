import type { Metadata } from "next";
import Link from "next/link";
import { SellerProfileScreen } from "@/app/ui/seller-profile";

export const metadata: Metadata = { title: "Seller profile" };

export default function SellerPage() {
  return (
    <main className="account-shell">
      <Link className="text-sm font-medium text-muted-foreground hover:text-foreground" href="/account">Back to account</Link>
      <h1>Seller profile</h1>
      <SellerProfileScreen />
    </main>
  );
}
