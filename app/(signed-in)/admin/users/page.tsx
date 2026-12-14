import type { Metadata } from "next";
import { AdminUsers } from "@/app/ui/admin-users";
export const metadata: Metadata = { title: "Users" };
export default function UsersPage() { return <AdminUsers />; }
