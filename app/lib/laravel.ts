import "server-only";
import type { z } from "zod";
import { readProblem } from "./api/errors";

import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const sessionCookie = "asone_session";
const origin = process.env.FRONTEND_ORIGIN ?? "http://localhost:3000";
const apiUrl = process.env.LARAVEL_API_URL ?? "http://127.0.0.1:8000/api";
const noStore = { "Cache-Control": "no-store" };

export const sessionOptions = {
  httpOnly: true,
  secure: origin.startsWith("https://"),
  sameSite: "lax",
  path: "/",
} as const;

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: noStore });
}

export function emptySessionResponse() {
  const response = new NextResponse(null, { status: 204, headers: noStore });
  response.cookies.set(sessionCookie, "", { ...sessionOptions, maxAge: 0 });

  return response;
}

export function checkOrigin(request: Request) {
  if (request.headers.get("origin") !== origin) {
    return json({ message: "Invalid request origin." }, 403);
  }
}

export async function mutationBody(request: Request) {
  const rejected = checkOrigin(request);
  if (rejected) return rejected;

  const body: unknown = await request.json().catch(() => null);
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return json({ message: "Expected a JSON object." }, 400);
  }

  return body;
}

export async function sessionToken() {
  return (await cookies()).get(sessionCookie)?.value;
}

export async function laravel(
  path: string,
  { method = "GET", body, token, timeoutMs = 10_000 }: { method?: string; body?: object; token?: string; timeoutMs?: number } = {},
) {
  const headers = new Headers({ Accept: "application/json" });
  if (body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  try {
    return await fetch(`${apiUrl.replace(/\/$/, "")}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    return unavailable();
  }
}

export function unavailable() {
  return json({ message: "The account service is temporarily unavailable." }, 502);
}

export async function relay(upstream: Response, schema?: z.ZodType) {
  if (upstream.status >= 500) return unavailable();

  const payload: unknown = await upstream.json().catch(() => null);
  const parsed = upstream.ok && schema ? schema.safeParse(payload) : undefined;
  if (upstream.ok && (payload === null || parsed?.success === false)) return unavailable();

  const response = json(upstream.ok ? parsed?.data ?? payload : readProblem(payload), upstream.status);
  const retryAfter = upstream.headers.get("Retry-After");
  if (retryAfter) response.headers.set("Retry-After", retryAfter);

  return response;
}
