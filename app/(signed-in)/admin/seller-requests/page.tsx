import type { Metadata } from "next";
import { SellerRequests } from "@/app/ui/admin-sellers";
export const metadata: Metadata = { title: "Seller requests" };
export default function SellerRequestsPage() { return <SellerRequests />; }
