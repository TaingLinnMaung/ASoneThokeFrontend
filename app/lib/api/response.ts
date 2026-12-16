import type { z } from "zod";
import { ApiRequestError, readProblem } from "./errors";

export function validated<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new ApiRequestError(502, {});
  return result.data;
}

export async function readResponse<T>(response: Response, schema: z.ZodType<T>): Promise<T> {
  if (response.status === 204) return validated(schema, undefined);
  const body: unknown = await response.json().catch((error: unknown) => {
    if (error instanceof Error && error.name === "AbortError") throw error;
    return null;
  });
  if (!response.ok) {
    const problem = response.status >= 500 ? {} : readProblem(body);
    throw new ApiRequestError(response.status, problem, response.headers.get("Retry-After"));
  }
  return validated(schema, body);
}

export async function request<T>(url: string, schema: z.ZodType<T>, init?: RequestInit): Promise<T> {
  try {
    const response = await fetch(url, { cache: "no-store", ...init });
    return await readResponse(response, schema);
  } catch (error) {
    if (error instanceof ApiRequestError || init?.signal?.aborted || (error instanceof Error && error.name === "AbortError")) {
      throw error;
    }
    throw new ApiRequestError(0, { message: "Unable to reach the service. Please try again." });
  }
}
