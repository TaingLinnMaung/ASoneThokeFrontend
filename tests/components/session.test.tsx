// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SignedInCache } from "@/app/ui/signed-in-cache";
import { AccountDetails } from "@/app/ui/account-details";
import { AuthForm } from "@/app/ui/auth-form";
import { RoleForm, SignOutButton } from "@/app/ui/account-controls";
import { SellerShell, SellerSession, SellerApproval } from "@/app/ui/seller-shell";
import { AdminShell } from "@/app/ui/admin-shell";

const router = { replace: vi.fn(), refresh: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router, usePathname: () => "/admin" }));
const request = vi.fn<typeof fetch>();
const account = { id: 1, name: "Buyer", role: "user", email: "buyer@example.test" };
const button = (name: string) => screen.getByRole("button", { name });
const user = () => userEvent.setup();

beforeEach(() => {
  vi.clearAllMocks();
  request.mockReset();
  vi.stubGlobal("fetch", request);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
});
afterEach(cleanup);

async function enterCredentials(mode: "login" | "register" = "login") {
  const actor = user();
  render(<AuthForm mode={mode} />, { wrapper: SignedInCache });
  await actor.type(screen.getByLabelText("Email address"), account.email);
  await actor.type(screen.getByLabelText("Password"), "password");
  if (mode === "register") {
    await actor.type(screen.getByLabelText("Full name"), account.name);
    await actor.type(screen.getByLabelText("Confirm password"), "password");
  }
  return actor;
}

it.each(["login", "register"] as const)("submits %s and navigates to the expected page", async (mode) => {
  const actor = await enterCredentials(mode);
  const register = mode === "register";
  request.mockResolvedValue(register ? Response.json({ data: account }, { status: 201 }) : new Response(null, { status: 204 }));
  await actor.click(button(register ? "Create account" : "Sign in"));
  expect(request).toHaveBeenCalledWith("/api/auth/" + mode, expect.objectContaining({ method: "POST" }));
  expect(JSON.parse(String(request.mock.calls[0][1]?.body))).toEqual({
    email: account.email, password: "password",
    ...(register ? { name: account.name, password_confirmation: "password" } : {}),
  });
  expect(router.replace).toHaveBeenCalledWith(register ? "/login?registered=1" : "/account");
  expect(router.refresh).toHaveBeenCalled();
});

it("keeps input and links server validation to the email control", async () => {
  request.mockResolvedValue(Response.json({ errors: { email: ["Already registered"] } }, { status: 422 }));
  const actor = await enterCredentials("register");
  await actor.click(button("Create account"));
  const email = screen.getByLabelText("Email address");
  expect(email).toHaveValue(account.email);
  expect(email).toBeInvalid();
  expect(email).toHaveAccessibleDescription("Already registered");
  expect(router.replace).not.toHaveBeenCalled();
});

it("disables submission during login and permits retry after failure", async () => {
  const pending = Promise.withResolvers<Response>();
  request.mockReturnValue(pending.promise);
  const actor = await enterCredentials();
  await actor.dblClick(button("Sign in"));
  expect(button("Signing in…")).toBeDisabled();
  expect(request).toHaveBeenCalledTimes(1);
  pending.resolve(Response.json({ message: "Invalid credentials" }, { status: 401 }));
  expect(await screen.findByText("Invalid credentials")).toBeVisible();
  expect(button("Sign in")).toBeEnabled();
});

it("explains a login network failure", async () => {
  request.mockRejectedValue(new Error("Offline"));
  const actor = await enterCredentials();
  await actor.click(button("Sign in"));
  expect(await screen.findByText(/Unable to reach/)).toBeVisible();
});

it("returns to login after sign out", async () => {
  request.mockResolvedValue(new Response(null, { status: 204 }));
  render(<SignOutButton />, { wrapper: SignedInCache });
  await user().click(button("Sign out"));
  expect(request).toHaveBeenCalledWith("/api/auth/logout", { method: "POST", cache: "no-store" });
  expect(router.replace).toHaveBeenCalledWith("/login");
});

it.each(["offline", "denied"])("allows logout retry when %s", async (reason) => {
  if (reason === "offline") request.mockRejectedValue(new Error());
  else request.mockResolvedValue(Response.json({ message: "Denied" }, { status: 403 }));
  render(<SignOutButton />, { wrapper: SignedInCache });
  await user().click(button("Sign out"));
  expect(await screen.findByText(reason === "offline" ? /Unable to reach/ : "Denied")).toBeVisible();
  expect(button("Sign out")).toBeEnabled();
  expect(router.replace).not.toHaveBeenCalled();
});

it.each(["user", "admin", "super-admin"])("shows account permissions for %s", async (role) => {
  request.mockResolvedValue(Response.json({ data: { ...account, role } }));
  render(<AccountDetails />, { wrapper: SignedInCache });
  expect(await screen.findByText(account.email)).toBeVisible();
  expect(Boolean(screen.queryByText("Admin dashboard"))).toBe(role !== "user");
  expect(Boolean(screen.queryByText("Manage user roles"))).toBe(role === "super-admin");
});

it("redirects to login on session expiry", async () => {
  request.mockResolvedValue(Response.json({}, { status: 401 }));
  render(<AccountDetails />, { wrapper: SignedInCache });
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login"));
  expect(screen.queryByText(account.email)).toBeNull();
});

it("recovers account data after retry", async () => {
  request.mockResolvedValueOnce(Response.json({}, { status: 502 })).mockResolvedValueOnce(Response.json({ data: account }));
  render(<AccountDetails />, { wrapper: SignedInCache });
  expect(screen.getByRole("status")).toHaveTextContent("Loading account");
  await user().click(await screen.findByText("Try again"));
  expect(await screen.findByText(account.email)).toBeVisible();
});

it.each([200, 422])("submits a role change and shows the result for %i", async (status) => {
  request.mockResolvedValue(Response.json(status === 200 ? { data: { ...account, role: "admin" } }
    : { errors: { role: ["Role denied"] } }, { status }));
  render(<RoleForm currentUserId={2} />, { wrapper: SignedInCache });
  const actor = user();
  await actor.type(screen.getByLabelText("User ID"), "1");
  await actor.selectOptions(screen.getByLabelText("Role"), "admin");
  await actor.click(button("Update role"));
  expect(request).toHaveBeenCalledWith("/api/users/1/role", expect.objectContaining({ method: "PATCH" }));
  expect(await screen.findByText(status === 200 ? /Buyer now has the admin role/ : "Role denied")).toBeVisible();
});

it.each([["missing", "Let’s set up your store"], ["pending", "Your store status"], ["active", "Product tools"]])(
  "gates product tools for a %s profile", async (status, title) => {
    request.mockImplementation(async (url) => {
      if (url === "/api/auth/me") return Response.json({ data: account });
      return status === "missing" ? new Response(null, { status: 404 }) : Response.json({ data: { id: 2, shop_name: "Shop", description: "Books", status } });
    });
    render(<SellerShell><SellerSession><SellerApproval>Product tools</SellerApproval></SellerSession></SellerShell>, { wrapper: SignedInCache });
    expect(await screen.findByText(title)).toBeVisible();
    if (status !== "active") expect(screen.queryByText("Product tools")).toBeNull();
  },
);

it("shows admin navigation and marks the current page", () => {
  render(<AdminShell user={{ ...account, role: "admin", status: "active", created_at: "2026-01-01" }}>Overview</AdminShell>, { wrapper: SignedInCache });
  expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "Users" })).toHaveAttribute("href", "/admin/users");
  expect(button("Sign out")).toBeVisible();
});

it("does not navigate after a malformed registration success", async () => {
  const actor = await enterCredentials("register");
  request.mockResolvedValue(Response.json({ data: { id: 1 } }, { status: 201 }));
  await actor.click(button("Create account"));
  expect(await screen.findByText(/temporarily unavailable/)).toBeVisible();
  expect(screen.getByLabelText("Full name")).toHaveValue(account.name);
  expect(router.replace).not.toHaveBeenCalled();
});
