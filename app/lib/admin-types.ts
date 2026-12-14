import type { User } from "@/app/lib/auth-types";

export type AdminUser = User & { status: "active" | "suspended"; created_at: string };
export type SellerStatus = "pending" | "active" | "suspend" | "reject";
export type AdminSeller = {
  id: number; shop_name: string; description: string; status: SellerStatus;
  created_at: string; user: AdminUser;
};
export type AdminOverview = {
  user: AdminUser; users_count: number; pending_sellers_count: number;
  active_sellers_count: number; suspended_users_count: number;
};
export type Paginated<T> = {
  data: T[];
  meta: { current_page: number; last_page: number; total: number; from: number | null; to: number | null };
};
