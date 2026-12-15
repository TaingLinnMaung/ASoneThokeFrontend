import { SellerSession } from "@/app/ui/seller-shell";
import type { Metadata } from "next";
import { SellerOverview } from "@/app/ui/seller-overview";
export const metadata: Metadata = { title: "Seller workspace" };
export default function SellerPage() { return <SellerSession><SellerOverview /></SellerSession>; }
