import { SellerSession } from "@/app/ui/seller-shell";
import type { Metadata } from "next";
import { SellerAssets } from "@/app/ui/seller-assets";
export const metadata: Metadata = { title: "File library" };
export default function Page() { return <SellerSession><SellerAssets /></SellerSession>; }
