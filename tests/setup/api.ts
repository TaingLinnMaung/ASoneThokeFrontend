import { afterAll, afterEach, beforeAll, vi } from "vitest";
import { setupServer } from "msw/node";

export const api = "https://backend.test/api";
export const origin = "https://shop.test";
export const server = setupServer();
export const session = { token: undefined as string | undefined };

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => name === "asone_session" && session.token ? { value: session.token } : undefined,
  }),
}));

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  server.resetHandlers();
  session.token = undefined;
});
afterAll(() => server.close());

export function post(path: string, body: unknown = {}, requestOrigin = origin) {
  return new Request(origin + "/api/" + path, {
    method: "POST",
    headers: { origin: requestOrigin, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}
