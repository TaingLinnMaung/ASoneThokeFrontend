// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import useSWR from "swr";
import { AdminUsers } from "@/app/ui/admin-users";
import { SellerRequests } from "@/app/ui/admin-sellers";
import { SignedInCache } from "@/app/ui/signed-in-cache";
import { account, timestamp } from "../setup/records";

const current = { ...account, id: 1, role: "super-admin" };
const user = { ...account, status: "active", created_at: timestamp };
const seller = {
  id: 3,
  shop_name: "New Store",
  description: "Books",
  user,
  status: "pending",
  created_at: timestamp,
};
const meta = { current_page: 1, last_page: 2, total: 22, from: 1, to: 1 };
const request = vi.fn<typeof fetch>();
const overview = vi.fn(async () => 1);
const button = (name: string) => screen.getByRole("button", { name });
const change = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("@/app/ui/admin-shell", () => ({ useAdminUser: () => current }));

function OverviewSubscriber() {
  useSWR("/api/admin/overview", overview);
  return null;
}
function show(Screen: typeof AdminUsers) {
  render(
    <>
      <OverviewSubscriber />
      <Screen />
    </>,
    { wrapper: SignedInCache },
  );
}
beforeEach(() => {
  current.role = "super-admin";
  overview.mockClear();
  request
    .mockReset()
    .mockImplementation(async (url) =>
      Response.json({ data: [String(url).includes("seller-profiles") ? seller : user], meta }),
    );
  vi.stubGlobal("fetch", request);
});
afterEach(cleanup);

it("keeps user management hidden from regular admins", async () => {
  current.role = "admin";
  show(AdminUsers);
  await screen.findByText(user.email);
  expect(screen.queryByRole("button", { name: "Manage" })).toBeNull();
});
it("prevents managing your own account", async () => {
  request.mockResolvedValueOnce(Response.json({ data: [{ ...user, id: current.id }], meta }));
  show(AdminUsers);
  expect(await screen.findByRole("button", { name: "Manage" })).toBeDisabled();
});
it("resets the users page and trims searches when applying filters", async () => {
  show(AdminUsers);
  await screen.findByText(user.email);
  fireEvent.click(button("Next page"));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
  await screen.findByText(user.email);
  change("Search users", "  A B ");
  change("Role", "admin");
  change("Status", "suspended");
  fireEvent.click(button("Apply filters"));
  await waitFor(() =>
    expect(request).toHaveBeenCalledWith(
      "/api/admin/users?q=A+B&role=admin&status=suspended&page=1",
      expect.anything(),
    ),
  );
});
it("prevents unchanged roles and refreshes the directory and overview after saving", async () => {
  show(AdminUsers);
  fireEvent.click(await screen.findByRole("button", { name: "Manage" }));
  expect(button("Save change")).toBeDisabled();
  change("Platform role", "admin");
  request.mockResolvedValueOnce(Response.json({ data: { ...account, role: "admin" } }));
  fireEvent.click(button("Save change"));
  await screen.findByText("User account updated.");
  expect(request).toHaveBeenCalledWith(
    "/api/users/7/role",
    expect.objectContaining({ method: "PATCH", body: '{"role":"admin"}' }),
  );
  expect(request).toHaveBeenCalledTimes(3);
  expect(overview).toHaveBeenCalledTimes(2);
});
it("submits a trimmed suspension reason and accepts 204", async () => {
  show(AdminUsers);
  fireEvent.click(await screen.findByRole("button", { name: "Manage" }));
  change("What would you like to change?", "status");
  change("Account status", "suspended");
  change("Reason for this change", "  Requested  ");
  request.mockResolvedValueOnce(new Response(null, { status: 204 }));
  fireEvent.click(button("Save change"));
  await screen.findByText("User account updated.");
  expect(request).toHaveBeenCalledWith(
    "/api/admin/users/7/status",
    expect.objectContaining({ body: '{"status":"suspended","reason":"Requested"}' }),
  );
});
it("starts with pending sellers and supports filtering approved shops", async () => {
  show(SellerRequests);
  await screen.findByText(seller.shop_name);
  expect(request.mock.calls[0][0]).toBe("/api/admin/seller-profiles?q=&status=pending&page=1");
  change("Search applicants", " Shop ");
  change("Status", "active");
  fireEvent.click(button("Apply filters"));
  await waitFor(() =>
    expect(request).toHaveBeenCalledWith(
      "/api/admin/seller-profiles?q=Shop&status=active&page=1",
      expect.anything(),
    ),
  );
});
it("saves a seller decision and refreshes both views", async () => {
  show(SellerRequests);
  fireEvent.click(await screen.findByRole("button", { name: "Review" }));
  expect(screen.getByLabelText("Decision")).toHaveValue("active");
  change("Decision", "reject");
  change("Reason for this decision", " Incomplete ");
  request.mockResolvedValueOnce(Response.json({ data: { ...seller, status: "reject" } }));
  fireEvent.click(button("Save decision"));
  await screen.findByText("Seller decision saved.");
  expect(request).toHaveBeenCalledWith(
    "/api/admin/seller-profiles/3/status",
    expect.objectContaining({ method: "PATCH", body: '{"status":"reject","reason":"Incomplete"}' }),
  );
  expect(request).toHaveBeenCalledTimes(3);
  expect(overview).toHaveBeenCalledTimes(2);
});
it("preserves a seller decision when validation fails", async () => {
  show(SellerRequests);
  fireEvent.click(await screen.findByRole("button", { name: "Review" }));
  change("Reason for this decision", "Short");
  request.mockResolvedValueOnce(
    Response.json({ errors: { reason: ["Give details"] } }, { status: 422 }),
  );
  fireEvent.click(button("Save decision"));
  await screen.findByText("Give details");
  expect(screen.getByLabelText("Reason for this decision")).toHaveValue("Short");
  expect(overview).toHaveBeenCalledOnce();
});
