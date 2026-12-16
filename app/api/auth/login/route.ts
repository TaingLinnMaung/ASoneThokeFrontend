import { loginToken } from "@/app/lib/api/schemas/auth";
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

  const result = loginToken.safeParse(await upstream.json().catch(() => null));
  if (!result.success) return unavailable();
  const token = result.data;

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
