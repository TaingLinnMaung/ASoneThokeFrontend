// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { FileUploader } from "@/app/ui/file-uploader";
import { ticket } from "../setup/records";
import { uploadFile } from "@/app/lib/seller-workspace-api";

const router = { replace: vi.fn() };
vi.mock("@/app/ui/use-upload-rules", () => ({
  useUploadRules: () => ({ formats: { "text/plain": { type: "text", extensions: ["txt"], max_bytes: 5242880 } } }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/app/lib/seller-workspace-api", { spy: true });

const refresh = vi.fn();
const transfer = vi.mocked(uploadFile);
const request = vi.fn<typeof fetch>();
const ready = () => Response.json({ data: { ...ticket.data, status: "ready", size_bytes: 5 } });
const button = (name: RegExp) => screen.getByRole("button", { name });
const cancel = () => fireEvent.click(button(/Cancel/));
const retry = () => fireEvent.click(button(/Retry/));

function start() {
  const view = render(<FileUploader onUploaded={refresh} />);
  fireEvent.change(document.getElementById("library-file")!, {
    target: { files: [new File(["hello"], "hello.txt")] },
  });
  fireEvent.click(button(/Upload file/));
  return view;
}

beforeEach(() => {
  request.mockReset();
  refresh.mockClear();
  router.replace.mockClear();
  transfer.mockReset().mockResolvedValue(undefined);
  vi.stubGlobal("fetch", request);
});
afterEach(cleanup);

it("aborts preparation immediately and keeps the selected file", () => {
  request.mockReturnValue(new Promise(() => {}));
  start();
  const init = request.mock.calls.find(([url]) => String(url).endsWith("initiate"))![1];
  cancel();
  expect(init?.signal?.aborted).toBe(true);
  expect(screen.getByText("hello.txt")).toBeVisible();
  expect(button(/Retry/)).toBeEnabled();
});

it("disables cancellation during server processing", async () => {
  request.mockImplementation(async url => String(url).endsWith("initiate")
    ? Response.json(ticket) : new Promise<Response>(() => {}));
  start();
  await waitFor(() => expect(transfer).toHaveBeenCalledOnce());
  expect(button(/Cancel/)).toBeDisabled();
});

it("ignores late initiation from a cancelled attempt while a retry is active", async () => {
  const old = Promise.withResolvers<Response>();
  const next = Promise.withResolvers<Response>();
  request.mockReturnValueOnce(old.promise).mockReturnValueOnce(next.promise).mockResolvedValueOnce(ready());
  start();
  cancel();
  retry();
  await act(async () => old.resolve(Response.json(ticket)));
  expect(transfer).not.toHaveBeenCalled();
  await act(async () => next.resolve(Response.json(ticket)));
  expect(await screen.findByText(/Your file is ready/)).toBeVisible();
  expect(refresh).toHaveBeenCalledOnce();
});

it("aborts a PUT, ignores late progress and reuses the ticket on retry", async () => {
  const put = Promise.withResolvers<void>();
  transfer.mockReturnValueOnce(put.promise);
  request.mockResolvedValueOnce(Response.json(ticket)).mockResolvedValueOnce(ready());
  start();
  await waitFor(() => expect(transfer).toHaveBeenCalledOnce());
  const [, , , , signal, progress] = transfer.mock.calls[0];
  act(() => progress(47));
  expect(screen.getByRole("progressbar")).toHaveAttribute("value", "47");
  cancel();
  expect(signal.aborted).toBe(true);
  expect(screen.getByText(/Upload cancelled/)).toBeVisible();
  retry();
  await act(async () => { progress(99); put.resolve(); });
  expect(await screen.findByText(/Your file is ready/)).toBeVisible();
  expect(transfer).toHaveBeenCalledTimes(2);
  expect(request).toHaveBeenCalledTimes(2);
  expect(refresh).toHaveBeenCalledOnce();
});

it("prevents duplicate starts and aborts when leaving during transfer", async () => {
  request.mockResolvedValueOnce(Response.json(ticket));
  transfer.mockReturnValue(new Promise(() => {}));
  const view = start();
  fireEvent.click(button(/Upload file/));
  await waitFor(() => expect(transfer).toHaveBeenCalledOnce());
  view.unmount();
  expect(transfer.mock.calls[0][4].aborted).toBe(true);
  expect(request).toHaveBeenCalledOnce();
});

it("leaves server processing alone on unmount and ignores the late response", async () => {
  const done = Promise.withResolvers<Response>();
  request.mockResolvedValueOnce(Response.json(ticket)).mockReturnValueOnce(done.promise);
  const view = start();
  await screen.findByText("Processing your file…");
  view.unmount();
  expect(request.mock.calls[1][1]?.signal).toBeUndefined();
  await act(async () => done.resolve(ready()));
  expect(refresh).not.toHaveBeenCalled();
});

it("retries a failed preparation with a fresh request", async () => {
  request.mockRejectedValueOnce(new Error("Offline")).mockResolvedValueOnce(Response.json(ticket)).mockResolvedValueOnce(ready());
  start();
  await screen.findByText(/Unable to reach/);
  retry();
  await screen.findByText(/Your file is ready/);
  expect(request.mock.calls[1][0]).toBe("/api/workspace/assets/initiate");
});

it("renews an expired ticket after a transfer failure", async () => {
  request.mockResolvedValueOnce(Response.json({ ...ticket, upload: { ...ticket.upload, expires_at: "2000-01-01T00:00:00Z" } }))
    .mockResolvedValueOnce(Response.json(ticket)).mockResolvedValueOnce(ready());
  transfer.mockRejectedValueOnce(new Error("Disconnected"));
  start();
  await screen.findByText("Disconnected");
  retry();
  await screen.findByText(/Your file is ready/);
  expect(request.mock.calls[1][0]).toBe("/api/workspace/assets/initiate");
});

it.each([503, 502])("retries only processing after %i", async status => {
  request.mockResolvedValueOnce(Response.json(ticket))
    .mockResolvedValueOnce(Response.json({ message: "Unavailable" }, { status })).mockResolvedValueOnce(ready());
  start();
  await screen.findByText(/temporarily unavailable/);
  retry();
  await screen.findByText(/Your file is ready/);
  expect(transfer).toHaveBeenCalledOnce();
  expect(request.mock.calls[2][0]).toBe(`/api/workspace/assets/${ticket.data.id}/complete`);
});

it("refreshes metadata after conflict and recognizes an already ready asset", async () => {
  request.mockResolvedValueOnce(Response.json(ticket))
    .mockResolvedValueOnce(Response.json({}, { status: 409 })).mockResolvedValueOnce(ready());
  start();
  await screen.findByText(/Your file is ready/);
  expect(request.mock.calls[2][0]).toBe(`/api/workspace/assets/${ticket.data.id}`);
});

it("requests a fresh ticket after a confirmed expiry", async () => {
  request.mockResolvedValueOnce(Response.json(ticket))
    .mockResolvedValueOnce(Response.json({}, { status: 409 }))
    .mockResolvedValueOnce(Response.json({ data: { ...ticket.data, status: "expired" } }))
    .mockResolvedValueOnce(Response.json(ticket)).mockResolvedValueOnce(ready());
  start();
  await screen.findByText(/Upload unavailable/);
  retry();
  await screen.findByText(/Your file is ready/);
  expect(request.mock.calls[3][0]).toBe("/api/workspace/assets/initiate");
});

it("requires a corrected file after content rejection", async () => {
  request.mockResolvedValueOnce(Response.json(ticket))
    .mockResolvedValueOnce(Response.json({ errors: { file: ["Invalid contents"] } }, { status: 422 }));
  start();
  await screen.findByText("Invalid contents");
  expect(button(/Upload file/)).toBeDisabled();
});

it("does not claim success for a validating file", async () => {
  request.mockResolvedValueOnce(Response.json(ticket))
    .mockResolvedValueOnce(Response.json({ data: { ...ticket.data, status: "validating" } }, { status: 202 }));
  start();
  await screen.findByText(/still processing/);
  expect(button(/Retry processing/)).toBeEnabled();
  expect(screen.queryByText(/Your file is ready/)).toBeNull();
});

it("blocks retries until the rate limit expires", async () => {
  vi.useFakeTimers();
  try {
    request.mockResolvedValueOnce(Response.json({ message: "Slow down" }, { status: 429, headers: { "Retry-After": "3" } }));
    start();
    await act(async () => vi.advanceTimersByTimeAsync(1000));
    expect(button(/Retry/)).toBeDisabled();
    await act(async () => vi.advanceTimersByTimeAsync(3000));
    expect(button(/Retry/)).toBeEnabled();
  } finally {
    vi.useRealTimers();
  }
});

it("validates dropped files before uploading", () => {
  render(<FileUploader onUploaded={refresh} />);
  const zone = screen.getByText(/Drop a file/);
  fireEvent.dragOver(zone);
  fireEvent.drop(zone, { dataTransfer: { files: [new File(["x"], "bad.exe")] } });
  expect(screen.getByText(/Choose a supported file format/)).toBeVisible();
  expect(button(/Upload file/)).toBeDisabled();
  expect(request).not.toHaveBeenCalled();
});

it("redirects an expired session before any file transfer", async () => {
  request.mockResolvedValueOnce(Response.json({}, { status: 401 }));
  start();
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login"));
  expect(transfer).not.toHaveBeenCalled();
});

it("does not accept a ready response for a different file", async () => {
  request.mockResolvedValueOnce(Response.json(ticket))
    .mockResolvedValueOnce(Response.json({ data: { ...ticket.data, id: "4ddec8fd-58e0-4b0a-93c0-9c5af088c6f8", status: "ready" } }));
  start();
  await screen.findByText(/Unable to confirm/);
  expect(button(/Retry processing/)).toBeEnabled();
});

it("shows the rejection reason when a conflict resolves to rejected", async () => {
  request.mockResolvedValueOnce(Response.json(ticket))
    .mockResolvedValueOnce(Response.json({}, { status: 409 }))
    .mockResolvedValueOnce(Response.json({ data: { ...ticket.data, status: "rejected", failure_reason: "Invalid bytes" } }));
  start();
  await screen.findByText("Invalid bytes");
  expect(button(/Upload file/)).toBeDisabled();
});

it("stops before PUT when an upload ticket is malformed and accepts a corrected retry", async () => {
  request.mockResolvedValueOnce(Response.json({ ...ticket, upload: { url: "https://storage.test/private" } }))
    .mockResolvedValueOnce(Response.json(ticket)).mockResolvedValueOnce(ready());
  start();
  await screen.findByText(/temporarily unavailable/);
  expect(transfer).not.toHaveBeenCalled();
  expect(screen.queryByText(/storage.test/)).toBeNull();
  retry();
  expect(await screen.findByText(/Your file is ready/)).toBeVisible();
  expect(transfer).toHaveBeenCalledOnce();
});

it("retains the completion ID after malformed success and never repeats the transfer", async () => {
  request.mockResolvedValueOnce(Response.json(ticket))
    .mockResolvedValueOnce(Response.json({ data: { status: "ready" } })).mockResolvedValueOnce(ready());
  start();
  await screen.findByText(/temporarily unavailable/);
  expect(button(/Retry processing/)).toBeEnabled();
  retry();
  await screen.findByText(/Your file is ready/);
  expect(transfer).toHaveBeenCalledOnce();
});
