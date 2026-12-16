import { resource } from "@/app/lib/api/schemas/common";
import { user } from "@/app/lib/api/schemas/auth";
import { json, laravel, relay, sessionToken } from "@/app/lib/laravel";

export async function GET() {
  const token = await sessionToken();
  if (!token) return json({ message: "Unauthenticated." }, 401);

  return relay(await laravel("/auth/me", { token }), resource(user));
}
