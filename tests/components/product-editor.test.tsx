// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { SellerProductEditor } from "@/app/ui/seller-product-editor";
import { SignedInCache } from "@/app/ui/signed-in-cache";

const router = { replace: vi.fn(), push: vi.fn() };
vi.mock("@/app/ui/use-upload-rules", () => ({
  useUploadRules: () => ({ formats: { "text/plain": { type: "text", extensions: ["txt"], max_bytes: 5242880 } } }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/app/ui/seller-shell", () => ({
  SellerApproval: ({ children }: React.PropsWithChildren) => children,
}));

const category = { id: 3, name: "Books", code: "books" };
const chapter = {
  id: 4,
  title: "Chapter one",
  status: "ready",
  size_bytes: 21,
  mime_type: "application/pdf",
  kind: "file",
  sort_order: 0,
  is_preview: false,
};
const product = {
  id: 2,
  title: "My book",
  slug: "my-book",
  category,
  description: null,
  price_mmk: 0,
  blocked_at: null,
  status: "draft",
  assets: [chapter],
};
const path = "/api/workspace/seller/products/2";
const button = (name: string) => screen.getByRole("button", { name });
const change = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const request = vi.fn<typeof fetch>();
beforeEach(() => {
  request.mockReset();
  router.push.mockClear();
  vi.stubGlobal("fetch", request);
});
afterEach(cleanup);

async function openEditor(
  overrides: object = {},
  mutation: () => Response = () => Response.json({ data: product }),
) {
  request.mockImplementation(async (url, init) => {
    if (init?.method) return mutation();
    return Response.json({
      data: String(url).endsWith("/categories") ? [category] : { ...product, ...overrides },
    });
  });
  render(<SellerProductEditor productId="2" />, { wrapper: SignedInCache });
  await screen.findByRole("option", { name: "Books" });
}

async function newProduct() {
  request.mockImplementation(async (_, init) =>
    Response.json({ data: init?.method ? product : [category] }),
  );
  render(<SellerProductEditor />, { wrapper: SignedInCache });
  await screen.findByRole("option", { name: "Books" });
}

it("generates a slug until a seller overrides it", async () => {
  await newProduct();
  change("Title", " My Book 2! ");
  expect(screen.getByLabelText("Product slug")).toHaveValue("my-book-2");
  change("Product slug", "custom");
  change("Title", "A new name");
  expect(screen.getByLabelText("Product slug")).toHaveValue("custom");
});

it("creates a free draft and navigates to the returned product", async () => {
  await newProduct();
  change("Title", "My book");
  change("Category", "3");
  fireEvent.click(button("Create draft"));
  await waitFor(() => expect(router.push).toHaveBeenCalledWith("/seller/products/2"));
  expect(request).toHaveBeenCalledWith(
    "/api/workspace/seller/products",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({
        title: "My book",
        slug: "my-book",
        description: "",
        category_id: 3,
        price_mmk: 0,
      }),
    }),
  );
});

it("saves details without replacing the existing slug and refreshes the record", async () => {
  await openEditor();
  change("Title", "Revised");
  fireEvent.click(button("Save details"));
  await screen.findByText("Product details saved.");
  const patch = request.mock.calls.find(([, init]) => init?.method === "PATCH");
  expect(patch?.[0]).toBe(path);
  expect(JSON.parse(String(patch?.[1]?.body))).toMatchObject({ title: "Revised", slug: "my-book" });
  expect(request.mock.calls.filter(([url]) => url === path)).toHaveLength(3);
});

it("preserves edited input after validation failure", async () => {
  await openEditor({}, () =>
    Response.json({ errors: { slug: ["Already in use"] } }, { status: 422 }),
  );
  change("Product slug", "existing");
  fireEvent.click(button("Save details"));
  await screen.findByText("Already in use");
  expect(screen.getByLabelText("Product slug")).toHaveValue("existing");
});

it.each([
  ["no attachments", { assets: [] }],
  ["only previews", { assets: [{ ...chapter, is_preview: true }] }],
  ["pending content", { assets: [chapter, { ...chapter, id: 5, status: "pending" }] }],
  ["failed content", { assets: [{ ...chapter, status: "failed" }] }],
  ["blocked product", { blocked_at: "2026-01-01T00:00:00Z" }],
] as const)("disables publication for %s", async (_, state) => {
  await openEditor(state);
  expect(button("Publish product")).toBeDisabled();
});

it("protects existing published files and hides the upload form", async () => {
  await openEditor({ status: "published" });
  expect(button("Remove Chapter one")).toBeDisabled();
  expect(button("Published")).toBeDisabled();
  expect(screen.queryByText("Upload content")).toBeNull();
});

it.each([
  ["draft", "Publish product", "publish", "Your product is published."],
  ["published", "Archive product", "archive", "Your product has been archived."],
] as const)("confirms the %s transition and revalidates", async (status, label, action, notice) => {
  await openEditor({ status });
  fireEvent.click(button(label));
  expect(request.mock.calls.some(([, init]) => init?.method)).toBe(false);
  fireEvent.click(button("Confirm"));
  await screen.findByText(notice);
  expect(request).toHaveBeenCalledWith(
    path + "/" + action,
    expect.objectContaining({ method: "POST" }),
  );
  expect(request.mock.calls.filter(([url]) => url === path)).toHaveLength(2);
});

it("cancels removal without sending a mutation", async () => {
  await openEditor();
  fireEvent.click(button("Remove Chapter one"));
  fireEvent.click(button("Cancel"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(request.mock.calls.some(([, init]) => init?.method)).toBe(false);
});

it("removes the chosen attachment after confirmation", async () => {
  await openEditor({}, () => new Response(null, { status: 204 }));
  fireEvent.click(button("Remove Chapter one"));
  fireEvent.click(button("Confirm"));
  await screen.findByText("Content removed.");
  expect(request).toHaveBeenCalledWith(
    path + "/assets/4",
    expect.objectContaining({ method: "DELETE" }),
  );
});

it("saves content metadata with numeric order and preview flag", async () => {
  await openEditor({}, () => Response.json({ data: chapter }));
  fireEvent.click(button("Edit Chapter one"));
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.change(dialog.getByLabelText("Display order"), { target: { value: "2" } });
  fireEvent.click(dialog.getByLabelText("Public preview"));
  fireEvent.click(button("Save content details"));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(request).toHaveBeenCalledWith(
    path + "/assets/4",
    expect.objectContaining({
      method: "PATCH",
      body: JSON.stringify({ title: "Chapter one", sort_order: 2, is_preview: true }),
    }),
  );
});
