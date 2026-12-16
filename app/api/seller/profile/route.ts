import { resource } from "@/app/lib/api/schemas/common";
import { sellerProfile } from "@/app/lib/api/schemas/seller";
import { json, laravel, relay, sessionToken } from "@/app/lib/laravel";

export async function GET() {
  const token = await sessionToken();
  if (!token) return json({ message: "Unauthenticated." }, 401);

  return relay(await laravel("/seller/profile", { token }), resource(sellerProfile));
}
