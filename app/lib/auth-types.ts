export const roles = ["user", "admin", "super-admin"] as const;

export type UserRole = (typeof roles)[number];

export type User = {
  id: number;
  name: string;
  email: string;
  role: UserRole;
};

export type ApiError = {
  message?: string;
  errors?: Record<string, string[]>;
};
