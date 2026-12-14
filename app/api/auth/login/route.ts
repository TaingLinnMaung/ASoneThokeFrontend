import { NextResponse } from "next/server";
import {
  laravel,
  mutationBody,
  relay,
  sessionCookie,
  sessionOptions,
  unavailable,
} from "@/app/lib/laravel";

export async function POST(request: Request) {
  const body = await mutationBody(request);
  if (body instanceof Response) return body;

  const upstream = await laravel("/auth/login", { method: "POST", body });
  if (!upstream.ok) return relay(upstream);

  const token = await upstream.json().catch(() => null);
  if (
    typeof token?.access_token !== "string" ||
    !/^[a-zA-Z0-9._~-]+$/.test(token.access_token) ||
    !Number.isSafeInteger(token.expires_in) ||
    token.expires_in <= 0
  ) {
    return unavailable();
  }

  const response = new NextResponse(null, {
    status: 204,
    headers: { "Cache-Control": "no-store" },
  });
  response.cookies.set(sessionCookie, token.access_token, {
    ...sessionOptions,
    maxAge: token.expires_in,
  });

  return response;
}
