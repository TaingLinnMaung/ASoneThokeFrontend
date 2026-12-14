import { ApiRequestError, jsonMutation } from "@/app/lib/client-api";
import type { Paginated } from "@/app/lib/admin-types";

export async function adminList<T>(url: string): Promise<Paginated<T>> {
  const response = await fetch(url, { cache: "no-store" });
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new ApiRequestError(response.status, body ?? {});
  if (!Array.isArray(body?.data) || !body.meta) throw new ApiRequestError(502, {});
  return body;
}

export async function adminUpdate(url: string, body: object) {
  const response = await fetch(url, jsonMutation("PATCH", body));
  if (!response.ok) throw new ApiRequestError(response.status, await response.json().catch(() => ({})));
}

export function adminError(error: unknown): string {
  if (error instanceof ApiRequestError) {
    if (error.status === 401) return "Your session has expired. Please sign in again.";
    if (error.status === 403) return "Your account does not have permission to perform this action.";
    return Object.values(error.problem.errors ?? {}).flat()[0] ?? error.problem.message ?? "The request could not be completed.";
  }
  return "Unable to reach the service. Please try again.";
}
