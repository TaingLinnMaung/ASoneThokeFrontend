import type { z } from "zod";
import type { adminSeller, adminUser, overview } from "./api/schemas/admin";
import type { pagination } from "./api/schemas/common";

export type AdminUser = z.infer<typeof adminUser>;
export type AdminSeller = z.infer<typeof adminSeller>;
export type SellerStatus = AdminSeller["status"];
export type AdminOverview = z.infer<typeof overview>;
export type Paginated<T> = { data: T[]; meta: z.infer<typeof pagination> };
