import { user } from "@/app/lib/api/schemas/auth";
import { sellerProfile } from "@/app/lib/api/schemas/seller";
import { account } from "../setup/records";
import { expect, it, vi } from "vitest";
import { jsonMutation, requestData } from "@/app/lib/client-api";

function respond(response: Response) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
}

it("unwraps records without caching personal data", async () => {
  respond(Response.json({ data: account }));
  expect(await requestData("/api/auth/me", user)).toEqual(account);
  expect(fetch).toHaveBeenCalledWith("/api/auth/me", { cache: "no-store" });
});

it("allows a missing profile only when requested", async () => {
  respond(new Response(null, { status: 404 }));
  expect(await requestData("/profile", sellerProfile, undefined, { allowMissing: true })).toBeNull();
});

it.each([401, 403, 404, 422])("keeps status %i and the upstream problem", async (status) => {
  respond(Response.json({ message: "Unavailable" }, { status }));
  await expect(requestData("/account", user)).rejects.toMatchObject({ status, message: "Unavailable" });
});

it("handles a non-JSON failure", async () => {
  respond(new Response("oops", { status: 503 }));
  await expect(requestData("/account", user)).rejects.toMatchObject({ status: 503, problem: {} });
});

it("rejects missing data on success", async () => {
  respond(Response.json({}));
  await expect(requestData("/account", user)).rejects.toMatchObject({ status: 502 });
});

it("serializes a JSON mutation", () => {
  expect(jsonMutation("PATCH", { role: "user" })).toEqual({
    method: "PATCH", headers: { "Content-Type": "application/json" }, body: '{"role":"user"}',
  });
});
