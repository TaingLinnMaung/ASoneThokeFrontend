// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ProductContentUpload } from "@/app/ui/products/product-content-upload";
import { FileUploader } from "@/app/ui/file-uploader";
import { SignedInCache } from "@/app/ui/signed-in-cache";
import { uploadFile } from "@/app/lib/seller-workspace-api";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("@/app/lib/seller-workspace-api", { spy: true });
afterEach(() => {
  cleanup();
  vi.mocked(uploadFile).mockReset();
});

const product = {
  "image/jpeg": { type: "image", extensions: ["jpg", "jpeg"], max_bytes: 4 },
  "audio/mpeg": { type: "audio", extensions: ["mp3"], max_bytes: 4 },
  "application/zip": { type: "archive", extensions: ["zip"], max_bytes: 4 },
  "video/mp4": { type: "video", extensions: ["mp4"], max_bytes: 4 },
};
const rules = {
  data: {
    product,
    standalone: { "text/plain": { type: "text", extensions: ["txt"], max_bytes: 2 } },
  },
};
const show = () =>
  render(<ProductContentUpload productId={3} changed={vi.fn()} />, { wrapper: SignedInCache });

it.each([
  ["JPG", "file"],
  ["jpeg", "file"],
  ["mp3", "file"],
  ["zip", "file"],
  ["mp4", "video"],
])("submits %s at the configured byte limit", async (ext, kind) => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(rules)));
  vi.mocked(uploadFile).mockResolvedValue(undefined);
  show();
  const input = await screen.findByLabelText("File");
  expect(input).toHaveAttribute("accept", ".jpg,.jpeg,.mp3,.zip,.mp4");
  fireEvent.change(input, { target: { files: [new File(["1234"], "test." + ext)] } });
  fireEvent.change(screen.getByLabelText("Content title"), { target: { value: "My lesson" } });
  fireEvent.submit(input.closest("form")!);
  await waitFor(() => expect(uploadFile).toHaveBeenCalledOnce());
  const body = vi.mocked(uploadFile).mock.calls[0][2] as FormData;
  expect(body.get("kind")).toBe(kind);
  expect((body.get("file") as File).size).toBe(4);
});

it.each([
  ["bad.zip", "12345", /exceeds the 4 bytes/],
  ["bad.mp3", "", /empty/],
  ["bad.txt", "x", /supported file/],
])("blocks invalid %s locally", async (name, contents, message) => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(rules)));
  show();
  const input = await screen.findByLabelText("File");
  fireEvent.change(input, { target: { files: [new File([contents], name)] } });
  fireEvent.submit(input.closest("form")!);
  expect(screen.getByText(message)).toBeVisible();
  expect(uploadFile).not.toHaveBeenCalled();
});

it("keeps the library unavailable until malformed rules are retried", async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ data: { product, standalone: {} } }))
    .mockResolvedValueOnce(Response.json(rules));
  vi.stubGlobal("fetch", request);
  render(<FileUploader onUploaded={vi.fn()} />, { wrapper: SignedInCache });
  const retry = await screen.findByText("Try again");
  expect(screen.queryByLabelText("Library file")).toBeNull();
  fireEvent.click(retry);
  const input = await screen.findByLabelText("Library file");
  expect(input).toHaveAttribute("accept", ".txt");
  fireEvent.change(input, { target: { files: [new File(["abc"], "a.txt")] } });
  expect(screen.getByText(/exceeds the 2 bytes/)).toBeVisible();
});
