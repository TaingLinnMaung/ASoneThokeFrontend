import { SellerSession } from "@/app/ui/seller-shell";
import type { Metadata } from "next";
import { SellerProducts } from "@/app/ui/seller-products";
export const metadata: Metadata = { title: "Your products" };
export default function Page() { return <SellerSession><SellerProducts /></SellerSession>; }
