import { NextResponse } from "next/server";
import { json, laravel, mutationBody, relay, sessionToken } from "@/app/lib/laravel";

export async function PATCH(request: Request, { params }: RouteContext<"/api/admin/seller-profiles/[sellerId]/status">) {
  const body = await mutationBody(request);
  if (body instanceof Response) return body;
  const token = await sessionToken();
  if (!token) return json({ message: "Unauthenticated." }, 401);
  const { sellerId } = await params;
  if (!/^[1-9]\d*$/.test(sellerId)) return json({ message: "Not found." }, 404);
  const upstream = await laravel(`/admin/seller-profiles/${sellerId}/status`, { method: "PATCH", token, body });
  if (upstream.status === 204) return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  return relay(upstream);
}
