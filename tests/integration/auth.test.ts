import { account } from "../setup/records";
import { expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { api, origin, post, server, session } from "../setup/api";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as register } from "@/app/api/auth/register/route";
import { POST as logout } from "@/app/api/auth/logout/route";
import { GET as me } from "@/app/api/auth/me/route";

const credentials = { email: "buyer@example.test", password: "example-password" };
const token = { access_token: "private.test-token", expires_in: 3600 };
const signIn = () => login(post("auth/login", credentials));
const signOut = () => logout(post("auth/logout"));

it("sets a secure server session for exactly the token lifetime and sends no token body", async () => {
  let sent;
  server.use(http.post(api + "/auth/login", async ({ request }) => {
    sent = await request.json();
    return HttpResponse.json(token);
  }));
  const response = await signIn();
  expect(sent).toEqual(credentials);
  expect(response.status).toBe(204);
  expect(await response.text()).toBe("");
  expect(response.headers.get("cache-control")).toBe("no-store");
  const cookie = response.headers.get("set-cookie")?.split("; ");
  expect(cookie).toEqual(expect.arrayContaining(["asone_session=" + token.access_token, "Max-Age=3600", "Secure", "HttpOnly", "SameSite=lax", "Path=/"]));
});

it.each([401, 403, 422, 429])("relays login failure %i without setting a session", async (status) => {
  const problem = { message: "Denied", errors: { email: ["Invalid"] } };
  server.use(http.post(api + "/auth/login", () => HttpResponse.json(problem, {
    status, headers: { "Retry-After": "60" },
  })));
  const response = await signIn();
  expect(response.status).toBe(status);
  expect(response.headers.get("set-cookie")).toBeNull();
  expect(response.headers.get("retry-after")).toBe("60");
  expect(await response.json()).toEqual(problem);
});

it.each([
  {}, { ...token, access_token: "bad token" }, { ...token, expires_in: 0 },
  { ...token, expires_in: 1.5 }, { ...token, expires_in: "3600" },
])("rejects invalid upstream credentials %j", async (invalid) => {
  server.use(http.post(api + "/auth/login", () => HttpResponse.json(invalid)));
  const response = await signIn();
  expect(response.status).toBe(502);
  expect(response.headers.has("set-cookie")).toBe(false);
});

it("handles a non-JSON login response", async () => {
  server.use(http.post(api + "/auth/login", () => HttpResponse.text("oops")));
  expect((await signIn()).status).toBe(502);
});

it("converts a network failure to an unavailable response", async () => {
  server.use(http.post(api + "/auth/login", () => HttpResponse.error()));
  expect((await signIn()).status).toBe(502);
});

it("sanitizes timeouts without revealing upstream details", async () => {
  vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new DOMException("private details", "TimeoutError"));
  const response = await signIn();
  expect(response.status).toBe(502);
  expect(await response.text()).not.toContain("private details");
});

it.each([login, register, logout])("rejects a foreign origin before forwarding (%#)", async (handler) => {
  const fetch = vi.spyOn(globalThis, "fetch");
  const response = await handler(post("auth", {}, "https://another.test"));
  expect(response.status).toBe(403);
  expect(fetch).not.toHaveBeenCalled();
});

it.each(["{", "[]", "null", "false"])("rejects invalid JSON input %s", async (body) => {
  const response = await login(new Request(origin, { method: "POST", headers: { origin }, body }));
  expect(response.status).toBe(400);
});

it("registers without creating a session", async () => {
  const user = { data: account };
  server.use(http.post(api + "/auth/register", () => HttpResponse.json(user, { status: 201 })));
  const response = await register(post("auth/register", { ...credentials, name: "Buyer", password_confirmation: credentials.password }));
  expect(response.status).toBe(201);
  expect(await response.json()).toEqual(user);
  expect(response.headers.has("set-cookie")).toBe(false);
});

it.each(["email", "password"])("preserves registration errors for %s", async (field) => {
  const problem = { errors: { [field]: ["Invalid field"] } };
  server.use(http.post(api + "/auth/register", () => HttpResponse.json(problem, { status: 422 })));
  const response = await register(post("auth/register"));
  expect(response.status).toBe(422);
  expect(await response.json()).toEqual(problem);
});

it.each([204, 401])("clears the local cookie after logout status %i", async (status) => {
  session.token = "abc";
  let authorization;
  server.use(http.post(api + "/auth/logout", ({ request }) => {
    authorization = request.headers.get("authorization");
    return new HttpResponse(null, { status });
  }));
  const response = await signOut();
  expect(authorization).toBe("Bearer abc");
  expect(response.status).toBe(204);
  expect(response.cookies.get("asone_session")).toMatchObject({ value: "", maxAge: 0 });
});

it("logs out locally when already signed out", async () => {
  const fetch = vi.spyOn(globalThis, "fetch");
  expect((await signOut()).status).toBe(204);
  expect(fetch).not.toHaveBeenCalled();
});

it("preserves the session when revocation fails", async () => {
  session.token = "abc";
  server.use(http.post(api + "/auth/logout", () => HttpResponse.text("private", { status: 500 })));
  const response = await signOut();
  expect(response.status).toBe(502);
  expect(response.headers.has("set-cookie")).toBe(false);
  expect(await response.text()).not.toContain("private");
});

it("denies an absent session locally", async () => {
  const fetch = vi.spyOn(globalThis, "fetch");
  expect((await me()).status).toBe(401);
  expect(fetch).not.toHaveBeenCalled();
});

it("forwards the session to Laravel and prevents caching account details", async () => {
  session.token = "abc";
  server.use(http.get(api + "/auth/me", ({ request }) =>
    HttpResponse.json({ data: { ...account, id: request.headers.get("authorization") === "Bearer abc" ? 7 : 0 } })));
  const response = await me();
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual({ data: account });
});

it.each([[401, 401], [200, 502]])("handles a non-JSON account response with status %i", async (status, expected) => {
  session.token = "expired";
  server.use(http.get(api + "/auth/me", () => HttpResponse.text("unexpected", { status })));
  expect((await me()).status).toBe(expected);
});

it("refuses a malformed account before it reaches the browser", async () => {
  session.token = "abc";
  server.use(http.get(api + "/auth/me", () => HttpResponse.json({ data: { ...account, role: "unknown" } })));
  expect((await me()).status).toBe(502);
});

it("does not accept an unexpected success body in place of logout confirmation", async () => {
  session.token = "abc";
  server.use(http.post(api + "/auth/logout", () => HttpResponse.json({ ok: true })));
  const response = await signOut();
  expect(response.status).toBe(502);
  expect(response.headers.get("set-cookie")).toBeNull();
});
