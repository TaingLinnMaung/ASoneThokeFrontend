import { SellerSession } from "@/app/ui/seller-shell";
import type { Metadata } from "next";
import { SellerProductEditor } from "@/app/ui/seller-product-editor";
export const metadata: Metadata = { title: "Create product" };
export default function Page() { return <SellerSession><SellerProductEditor /></SellerSession>; }
