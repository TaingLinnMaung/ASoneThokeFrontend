import type { z } from "zod";
import type { sellerProfile } from "./api/schemas/seller";

export type SellerProfile = z.infer<typeof sellerProfile>;
export type SellerRegistration = Pick<SellerProfile, "shop_name" | "description">;
