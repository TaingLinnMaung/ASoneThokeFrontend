import type { z } from "zod";
import type { user } from "./api/schemas/auth";
export { roles } from "./api/schemas/auth";
export type { ApiError } from "./api/errors";

export type User = z.infer<typeof user>;
export type UserRole = User["role"];
