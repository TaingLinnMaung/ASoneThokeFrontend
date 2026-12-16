import { z } from "zod";

const problem = z.object({
  message: z.string().optional(),
  errors: z.record(z.string(), z.array(z.string())).optional(),
});
export type ApiError = z.infer<typeof problem>;

export function readProblem(value: unknown): ApiError {
  const result = problem.safeParse(value);
  return result.success ? result.data : {};
}

const fallback: Record<number, string> = {
  400: "Check the request and try again.",
  403: "Your account does not have permission to perform this action.",
  404: "This item could not be found.",
  409: "This item has changed. Refresh and try again.",
  413: "The file is too large.",
  422: "Check the submitted information and try again.",
  429: "Too many requests. Please wait before trying again.",
};

export class ApiRequestError extends Error {
  constructor(public status: number, public problem: ApiError, public retryAfter?: string | null) {
    super(problem.message || fallback[status] || "The request could not be completed.");
  }
}

export function apiErrorMessage(error: unknown) {
  if (!(error instanceof ApiRequestError)) {
    return error instanceof Error ? error.message : "The request could not be completed.";
  }
  if (error.status === 401) return "Your session has expired. Please sign in again.";
  if (error.status >= 500) return "The service is temporarily unavailable. Please try again.";
  return Object.values(error.problem.errors ?? {}).flat().join(" ") || error.message;
}
