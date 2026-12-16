// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SellerAssets } from "@/app/ui/seller-assets";
import { SignedInCache } from "@/app/ui/signed-in-cache";
import { ticket } from "../setup/records";

vi.mock("@/app/ui/use-upload-rules", () => ({
  useUploadRules: () => ({ formats: { "text/plain": { type: "text", extensions: ["txt"], max_bytes: 5242880 } } }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
const file = { ...ticket.data, status: "ready" };
const pending = {
  ...ticket.data,
  id: "d4aaee83-62a4-4332-b68a-de13f14e8db8",
  original_name: "Notes.txt",
};
const request = vi.fn<typeof fetch>();
const button = (name: string) => screen.getByRole("button", { name });

beforeEach(async () => {
  request.mockReset().mockImplementation(async () =>
    Response.json({
      data: [file, pending],
      meta: { current_page: 1, last_page: 2, total: 21, from: 1, to: 2 },
    }),
  );
  vi.stubGlobal("fetch", request);
  render(<SellerAssets />, { wrapper: SignedInCache });
  await screen.findByText("hello.txt");
});
afterEach(cleanup);

it("keeps pending files unavailable", () => {
  expect(button("Open Notes.txt")).toBeDisabled();
  expect(button("Delete Notes.txt")).toBeDisabled();
  expect(button("Open hello.txt")).toBeEnabled();
});
it("filters the current page by name and status without refetching", () => {
  fireEvent.change(screen.getByLabelText("Find a file on this page"), {
    target: { value: "HELLO" },
  });
  expect(screen.queryByText("Notes.txt")).toBeNull();
  fireEvent.change(screen.getByLabelText("Status on this page"), { target: { value: "pending" } });
  expect(screen.getByText("No matching files on this page")).toBeVisible();
  expect(request).toHaveBeenCalledOnce();
});
it("requests the next page", async () => {
  fireEvent.click(button("Next page"));
  await waitFor(() =>
    expect(request).toHaveBeenCalledWith("/api/workspace/assets?page=2", expect.anything()),
  );
});
it("refreshes the list explicitly", async () => {
  fireEvent.click(button("Refresh"));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
});
it("keeps a file when the confirmation is dismissed", () => {
  fireEvent.click(button("Delete hello.txt"));
  fireEvent.click(button("Keep file"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(request).toHaveBeenCalledOnce();
});
it("deletes the selected file then revalidates", async () => {
  request.mockResolvedValueOnce(
    Response.json({ data: { ...file, status: "deleting" } }, { status: 202 }),
  );
  fireEvent.click(button("Delete hello.txt"));
  fireEvent.click(button("Delete file"));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(3));
  expect(request).toHaveBeenNthCalledWith(
    2,
    "/api/workspace/assets/" + file.id,
    expect.objectContaining({ method: "DELETE" }),
  );
  expect(screen.queryByRole("dialog")).toBeNull();
});
it("keeps the dialog open on a failed delete", async () => {
  request.mockResolvedValueOnce(Response.json({ message: "File unavailable" }, { status: 409 }));
  fireEvent.click(button("Delete hello.txt"));
  fireEvent.click(button("Delete file"));
  expect(await screen.findByText("File unavailable")).toBeVisible();
  expect(button("Delete file")).toBeEnabled();
});
