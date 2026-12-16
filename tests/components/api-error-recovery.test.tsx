// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AccountDetails } from "@/app/ui/account-details";
import { AdminOverviewPanel } from "@/app/ui/admin-overview";
import { AdminUsers } from "@/app/ui/admin-users";
import { SellerRequests } from "@/app/ui/admin-sellers";
import { SellerAssets } from "@/app/ui/seller-assets";
import { SellerProducts } from "@/app/ui/seller-products";
import { SignedInCache } from "@/app/ui/signed-in-cache";
import { account, timestamp } from "../setup/records";

const admin = { ...account, role: "admin", created_at: timestamp, status: "active" };
const stats = { user: admin, users_count: 1, suspended_users_count: 0, active_sellers_count: 0, pending_sellers_count: 0 };
const page = { data: [], meta: { current_page: 1, last_page: 1, total: 0, from: null, to: null } };

vi.mock("@/app/ui/use-upload-rules", () => ({
  useUploadRules: () => ({ formats: { "text/plain": { type: "text", extensions: ["txt"], max_bytes: 5242880 } } }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("@/app/ui/admin-shell", () => ({ useAdminUser: () => admin }));
vi.mock("@/app/ui/seller-shell", () => ({ SellerApproval: ({ children }: React.PropsWithChildren) => children }));
afterEach(cleanup);

it.each([
  ["account", AccountDetails, { data: account }, account.email],
  ["overview", AdminOverviewPanel, { data: stats }, "Total users"],
  ["users", AdminUsers, page, "No matching users"],
  ["seller applications", SellerRequests, page, "No requests waiting"],
  ["products", SellerProducts, page, "Make room for your first idea"],
  ["file library", SellerAssets, page, "Your library is ready for its first file"],
] as const)("recovers %s after a malformed response", async (_, Component, valid, expected) => {
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ data: {}, meta: {} }))
    .mockResolvedValueOnce(Response.json(valid));
  vi.stubGlobal("fetch", fetch);
  render(<Component />, { wrapper: SignedInCache });
  fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
  expect(await screen.findByText(expected)).toBeVisible();
  expect(fetch).toHaveBeenCalledTimes(2);
});
