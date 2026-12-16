import { resource } from "@/app/lib/api/schemas/common";
import { sellerProfile } from "@/app/lib/api/schemas/seller";
import { json, laravel, mutationBody, relay, sessionToken } from "@/app/lib/laravel";

export async function POST(request: Request) {
  const body = await mutationBody(request);
  if (body instanceof Response) return body;

  const token = await sessionToken();
  if (!token) return json({ message: "Unauthenticated." }, 401);

  return relay(await laravel("/seller/register", { method: "POST", token, body }), resource(sellerProfile));
}
