import { z } from "zod";
import { id } from "./common";

export const roles = ["user", "admin", "super-admin"] as const;
export const user = z.object({
  id, name: z.string(), email: z.string().min(1), role: z.enum(roles),
});
export const loginToken = z.object({
  access_token: z.string().regex(/^[a-zA-Z0-9._~-]+$/),
  expires_in: z.int().positive(),
});
