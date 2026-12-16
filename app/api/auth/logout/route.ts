import { checkOrigin, emptySessionResponse, unavailable, laravel, relay, sessionToken } from "@/app/lib/laravel";

export async function POST(request: Request) {
  const rejected = checkOrigin(request);
  if (rejected) return rejected;

  const token = await sessionToken();
  if (!token) return emptySessionResponse();

  const upstream = await laravel("/auth/logout", { method: "POST", token });
  if (upstream.status === 204 || upstream.status === 401) {
    return emptySessionResponse();
  }

  return upstream.ok ? unavailable() : relay(upstream);
}
