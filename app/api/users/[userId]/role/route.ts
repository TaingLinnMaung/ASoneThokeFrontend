import { resource } from "@/app/lib/api/schemas/common";
import { user } from "@/app/lib/api/schemas/auth";
import { json, laravel, mutationBody, relay, sessionToken } from "@/app/lib/laravel";

export async function PATCH(request: Request, { params }: RouteContext<"/api/users/[userId]/role">) {
  const body = await mutationBody(request);
  if (body instanceof Response) return body;

  const token = await sessionToken();
  if (!token) return json({ message: "Unauthenticated." }, 401);

  const { userId } = await params;
  if (!/^[1-9]\d*$/.test(userId)) return json({ message: "User not found." }, 404);

  return relay(await laravel(`/users/${userId}/role`, { method: "PATCH", token, body }), resource(user));
}
