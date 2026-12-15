import type { Metadata } from "next";
import { SignedInCache } from "@/app/ui/signed-in-cache";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ASoneThoke",
    template: "%s · ASoneThoke",
  },
  description: "Sign in and manage your ASoneThoke account.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body><SignedInCache>{children}</SignedInCache></body>
    </html>
  );
}
