import type { ReactNode } from "react";
import { SignedInCache } from "@/app/ui/signed-in-cache";

export default function SignedInLayout({ children }: { children: ReactNode }) {
  return <SignedInCache>{children}</SignedInCache>;
}
