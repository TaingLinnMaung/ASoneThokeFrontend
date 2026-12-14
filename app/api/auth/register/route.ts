import { laravel, mutationBody, relay } from "@/app/lib/laravel";

export async function POST(request: Request) {
  const body = await mutationBody(request);
  if (body instanceof Response) return body;

  return relay(await laravel("/auth/register", { method: "POST", body }));
}
