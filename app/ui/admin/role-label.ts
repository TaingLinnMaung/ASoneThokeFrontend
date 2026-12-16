import { type UserRole } from "@/app/lib/auth-types";

export const roleLabel = (role: UserRole) =>
  role === "super-admin" ? "Super admin" : role === "admin" ? "Admin" : "User";
