import type { ApiError } from "@/app/lib/auth-types";

export const accountKey = "/api/auth/me";

export class ApiRequestError extends Error {
  constructor(public status: number, public problem: ApiError) {
    super(problem.message ?? "The request could not be completed.");
  }
}

export function requestData<T>(path: string, init?: RequestInit): Promise<T>;
export function requestData<T>(path: string, init: RequestInit | undefined, options: { allowMissing: true }): Promise<T | null>;
export async function requestData<T>(
  path: string,
  init?: RequestInit,
  { allowMissing = false } = {},
): Promise<T | null> {
  const response = await fetch(path, { cache: "no-store", ...init });
  if (allowMissing && response.status === 404) return null;

  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new ApiRequestError(response.status, payload ?? {});
  if (payload?.data == null) throw new ApiRequestError(502, {});

  return payload.data;
}

export function jsonMutation(method: "POST" | "PATCH", body: object): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}
