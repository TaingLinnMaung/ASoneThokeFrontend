import { beforeEach, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { api, origin, post, server, session } from "../setup/api";
import { GET, POST, PATCH, DELETE } from "@/app/api/workspace/[...path]/route";

const products = "seller/products";
const upload = products + "/7/assets";
const context = (path: string) => ({ params: Promise.resolve({ path: path.split("/") }) });
const get = (path: string, query = "") =>
  GET(new Request(origin + "/api/workspace/" + path + query), context(path));

beforeEach(() => { session.token = "seller"; });

it("requires a session", async () => {
  session.token = undefined;
  expect((await get(products)).status).toBe(401);
});

it.each(["admin/users", "auth/me", "seller/products/0", "assets/123/access"])("blocks GET %s", async (path) => {
  expect((await get(path)).status).toBe(404);
});

it("rejects a product delete", async () => {
  expect((await DELETE(new Request(origin, { method: "DELETE" }), context(products + "/7"))).status).toBe(404);
});

it("checks origins before reading a mutation", async () => {
  const response = await POST(post(products, {}, "https://foreign.test"), context(products));
  expect(response.status).toBe(403);
});

it.each([["2", "?page=2"], ["0", ""], ["-1", ""], ["1234567", ""]])("filters query parameters for page %s", async (page, expected) => {
  server.use(http.get(api + "/" + products, ({ request }) =>
    HttpResponse.json({ query: new URL(request.url).search, auth: request.headers.get("authorization") })));
  const response = await get(products, "?page=" + page + "&other=ignored");
  expect(await response.json()).toEqual({ query: expected, auth: "Bearer seller" });
});

it("forwards a JSON edit with its field errors", async () => {
  const path = products + "/7";
  let submitted;
  server.use(http.patch(api + "/" + path, async ({ request }) => {
    submitted = await request.json();
    return HttpResponse.json({ errors: { title: ["Required"] }, trace: "private" }, { status: 422 });
  }));
  const request = new Request(origin, { method: "PATCH", headers: { origin }, body: '{"title":""}' });
  const response = await PATCH(request, context(path));
  expect(response.status).toBe(422);
  expect(submitted).toEqual({ title: "" });
  expect(await response.json()).toEqual({ errors: { title: ["Required"] } });
});

it("rejects arrays as mutation bodies", async () => {
  expect((await POST(post(products, []), context(products))).status).toBe(400);
});

it("returns empty, uncached delete responses", async () => {
  const path = upload + "/3";
  server.use(http.delete(api + "/" + path, () => new HttpResponse(null, { status: 204 })));
  const response = await DELETE(new Request(origin, { method: "DELETE", headers: { origin } }), context(path));
  expect(response.status).toBe(204);
  expect(await response.text()).toBe("");
  expect(response.headers.get("cache-control")).toBe("no-store");
});

it.each([[503, 503], [500, 502]])("maps completion failure %i safely", async (status, expected) => {
  const path = "assets/550e8400-e29b-41d4-a716-446655440000/complete";
  server.use(http.post(api + "/" + path, () => HttpResponse.text("private", { status })));
  const response = await POST(post(path), context(path));
  expect(response.status).toBe(expected);
  expect(await response.text()).not.toContain("private");
});

function multipart() {
  const body = new FormData();
  body.set("file", new File(["%PDF-test"], "test.pdf", { type: "application/pdf" }));
  return new Request(origin, { method: "POST", headers: { origin }, body });
}

it("requires a multipart product upload", async () => {
  expect((await POST(post(upload), context(upload))).status).toBe(415);
});

it("rejects excessive upload size before contacting Laravel", async () => {
  const request = multipart();
  request.headers.set("content-length", String(260 * 1024 * 1024 + 1));
  const fetch = vi.spyOn(globalThis, "fetch");
  expect((await POST(request, context(upload))).status).toBe(413);
  expect(fetch).not.toHaveBeenCalled();
});

it("streams the multipart boundary, file and session to Laravel", async () => {
  server.use(http.post(api + "/" + upload, async ({ request }) => {
    const file = (await request.formData()).get("file") as File;
    return HttpResponse.json({ name: file.name, body: await file.text(), auth: request.headers.get("authorization") }, { status: 201 });
  }));
  const response = await POST(multipart(), context(upload));
  expect(response.status).toBe(201);
  expect(await response.json()).toEqual({ name: "test.pdf", body: "%PDF-test", auth: "Bearer seller" });
});

it("handles interrupted multipart transfers", async () => {
  server.use(http.post(api + "/" + upload, () => HttpResponse.error()));
  expect((await POST(multipart(), context(upload))).status).toBe(502);
});

it("rejects streamed multipart overflow even without a Content-Length header", async () => {
  const request = multipart();
  request.headers.delete("content-length");
  const chunk = new Uint8Array(1024 * 1024);
  let remaining = 261;
  Object.defineProperty(request, "body", { value: new ReadableStream({
    pull(controller) {
      if (remaining-- > 0) controller.enqueue(chunk);
      else controller.close();
    },
  }) });
  vi.spyOn(globalThis, "fetch").mockImplementation(async (_, init) => {
    await (init?.body as ReadableStream).pipeTo(new WritableStream());
    return new Response();
  });
  expect((await POST(request, context(upload))).status).toBe(413);
});
