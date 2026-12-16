import type { z } from "zod";
import { jsonMutation } from "./client-api";
import { request } from "./api/response";

export { listFetcher as adminList } from "./client-api";
export { apiErrorMessage as adminError } from "./api/errors";

export function adminUpdate<T>(url: string, schema: z.ZodType<T>, body: object) {
  return request(url, schema, jsonMutation("PATCH", body));
}
