import { uploadTicket } from "@/app/lib/api/schemas/asset";
import { expect, it, vi } from "vitest";
import { uploadFile, workspaceMutation } from "@/app/lib/seller-workspace-api";

it("propagates an abort to the initiation request", async () => {
  const controller = new AbortController();
  vi.stubGlobal("fetch", vi.fn((_url, init: RequestInit) =>
    new Promise<Response>((_, reject) => {
      init.signal?.addEventListener("abort", () => reject(init.signal?.reason));
    }),
  ));
  const result = workspaceMutation("assets/initiate", "POST", uploadTicket, { filename: "a.txt" }, controller.signal);
  controller.abort();
  await expect(result).rejects.toMatchObject({ name: "AbortError" });
});

it.each(["PUT", "POST"] as const)("aborts the actual %s transport and removes its listener", async method => {
  const controller = new AbortController();
  const xhr = {
    open: vi.fn(), send: vi.fn(), upload: {}, setRequestHeader: vi.fn(),
    onabort: vi.fn(), onloadend: vi.fn(),
    abort: vi.fn(() => { xhr.onabort(); xhr.onloadend(); }),
  };
  vi.stubGlobal("XMLHttpRequest", class { constructor() { return xhr; } });
  const remove = vi.spyOn(controller.signal, "removeEventListener");
  const body = method === "POST" ? new FormData() : new File(["test"], "a.txt");
  const result = uploadFile("/upload", method, body, { "X-Upload": "signed" }, controller.signal, vi.fn());
  expect(xhr.send).toHaveBeenCalledWith(body);
  expect(xhr.setRequestHeader.mock.calls).toEqual([["X-Upload", "signed"]]);
  controller.abort();
  await expect(result).rejects.toThrow(method === "PUT" ? /cancelled/ : /server may have received/);
  expect(xhr.abort).toHaveBeenCalledOnce();
  expect(remove).toHaveBeenCalledWith("abort", expect.any(Function));
});

it("keeps the retry delay supplied by the workspace API", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({}, { status: 429, headers: { "Retry-After": "60" } })));
  await expect(workspaceMutation("assets/initiate", "POST", uploadTicket)).rejects.toMatchObject({ status: 429, retryAfter: "60" });
});
