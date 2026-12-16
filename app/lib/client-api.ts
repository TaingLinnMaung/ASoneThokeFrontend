import type { z } from "zod";
import { ApiRequestError } from "./api/errors";
import { request } from "./api/response";
import { pageOf, resource } from "./api/schemas/common";

export { ApiRequestError };
export const accountKey = "/api/auth/me";

export const listFetcher = <T extends z.ZodType>(item: T) => {
  const schema = pageOf(item);
  return (url: string) => request(url, schema);
};

export function requestData<T>(path: string, schema: z.ZodType<T>, init?: RequestInit): Promise<T>;
export function requestData<T>(path: string, schema: z.ZodType<T>, init: RequestInit | undefined, options: { allowMissing: true }): Promise<T | null>;
export async function requestData<T>(
  path: string, schema: z.ZodType<T>, init?: RequestInit, { allowMissing = false } = {},
): Promise<T | null> {
  try {
    return (await request(path, resource(schema), init)).data;
  } catch (error) {
    if (allowMissing && error instanceof ApiRequestError && error.status === 404) return null;
    throw error;
  }
}

export function jsonMutation(method: "POST" | "PATCH", body: object): RequestInit {
  return { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}
