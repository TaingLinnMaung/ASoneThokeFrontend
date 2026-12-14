import type { Metadata } from "next";
import { AdminOverviewPanel } from "@/app/ui/admin-overview";
export const metadata: Metadata = { title: "Admin dashboard" };
export default function AdminPage() { return <AdminOverviewPanel />; }
