import { adminUser } from "@/app/lib/api/schemas/admin";
import { product } from "@/app/lib/api/schemas/product";
import { expect, it, vi } from "vitest";
import { adminList } from "@/app/lib/admin-api";
import { workspaceList } from "@/app/lib/seller-workspace-api";

const meta = { current_page: 1, last_page: 1, from: null, to: null, total: 0 };
for (const [name, read] of [
  ["admin users", adminList(adminUser)],
  ["seller products", workspaceList(product)],
] as const) {
  it.each([
    {}, { data: null, meta }, { data: {}, meta }, { data: [] }, { data: [], meta: {} },
    { data: [], meta: { ...meta, total: -1 } }, { data: [], meta: { ...meta, current_page: 0 } },
    { data: [], meta: { ...meta, last_page: 1.5 } }, { data: [{ id: 1 }], meta },
  ])(name + " rejects malformed page %# before rendering", async payload => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(payload)));
    await expect(read("/list")).rejects.toMatchObject({ status: 502 });
  });

  it(name + " accepts an empty page with additional Laravel fields", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ data: [], meta, links: {}, extra: true })));
    await expect(read("/list")).resolves.toMatchObject({ data: [], meta });
  });
}
