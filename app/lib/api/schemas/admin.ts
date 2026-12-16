import { z } from "zod";
import { user } from "./auth";
import { count, timestamp } from "./common";
import { sellerProfile } from "./seller";

export const adminUser = user.extend({
  status: z.enum(["active", "suspended"]), created_at: timestamp,
});
export const adminSeller = sellerProfile.extend({ created_at: timestamp, user: adminUser });
export const overview = z.object({
  user: adminUser, users_count: count, pending_sellers_count: count,
  active_sellers_count: count, suspended_users_count: count,
});
