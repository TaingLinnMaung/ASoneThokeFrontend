import { json, laravel, relay, sessionToken } from "@/app/lib/laravel";

export async function GET(request: Request) {
  const token = await sessionToken();
  if (!token) return json({ message: "Unauthenticated." }, 401);
  const source = new URL(request.url).searchParams;
  const query = new URLSearchParams();
  for (const key of ["q", "status", "role", "page"]) {
    const value = source.get(key);
    if (value) query.set(key, value);
  }
  return relay(await laravel("/admin/seller-profiles?" + query.toString(), { token }));
}
