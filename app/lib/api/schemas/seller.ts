import { z } from "zod";
import { id } from "./common";

export const sellerProfile = z.object({
  id, shop_name: z.string(), description: z.string(),
  status: z.enum(["pending", "active", "suspend", "reject"]),
});
