import { SellerSession } from "@/app/ui/seller-shell";
import type { Metadata } from "next";
import { SellerProfileScreen } from "@/app/ui/seller-profile";
import { SellerHeading } from "@/app/ui/seller-shared";
export const metadata: Metadata = { title: "Store profile" };
export default function Page() { return <SellerSession><div className="max-w-3xl"><SellerHeading title="Store profile" description="Your store identity and seller approval status." /><SellerProfileScreen /></div></SellerSession>; }
