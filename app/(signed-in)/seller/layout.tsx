import { Suspense, type ReactNode } from "react";
import { SellerShell } from "@/app/ui/seller-shell";
import { SellerLoading } from "@/app/ui/seller-shared";
export default function SellerLayout({ children }: { children: ReactNode }) { return <Suspense fallback={<div className="account-shell"><SellerLoading /></div>}><SellerShell>{children}</SellerShell></Suspense>; }
