import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { signIn } from "./sign-in";

test("register, sign in, refresh, sign out and revisit a protected page", async ({ page }) => {
  const email = randomUUID() + "@example.test";
  await page.goto("/register");
  await page.getByLabel("Full name").fill("New Buyer");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("password");
  await page.getByLabel("Confirm password").fill("password");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Account created. Sign in to continue.")).toBeVisible();
  await signIn(page, email);
  const session = (await page.context().cookies()).find(cookie => cookie.name === "asone_session");
  expect(session).toMatchObject({ httpOnly: true, sameSite: "Lax", secure: false });
  await page.reload();
  await expect(page.getByText(email)).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/login");
  expect((await page.context().cookies()).some(cookie => cookie.name === "asone_session")).toBe(false);
  await page.goto("/account");
  await expect(page).toHaveURL("/login");
});

for (const path of ["/account", "/seller", "/admin"]) {
  test("guests are redirected from " + path, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL("/login");
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
  });
}

test("a buyer cannot open administration", async ({ page }) => {
  await signIn(page, "buyer@example.test");
  await page.goto("/admin");
  await expect(page).toHaveURL("/account");
  await expect(page.getByText("buyer@example.test")).toBeVisible();
  await expect(page.getByRole("link", { name: "Admin dashboard" })).toHaveCount(0);
});

test("admin sees the dashboard and seller totals", async ({ page }) => {
  await signIn(page, "admin@example.test");
  await page.getByRole("link", { name: "Admin dashboard" }).click();
  await expect(page.getByRole("heading", { name: "Welcome back, Admin." })).toBeVisible();
  await expect(page.getByText("Pending requests", { exact: true })).toBeVisible();
});

for (const status of ["pending", "active"]) {
  test(status + " seller sees the correct product permissions", async ({ page }) => {
    await signIn(page, status + "@example.test");
    await page.goto("/seller/products");
    const create = page.getByRole("link", { name: "Create product" });
    if (status === "pending") {
      await expect(page.getByText(/application is under review/)).toBeVisible();
      await expect(create).toHaveCount(0);
    } else {
      await expect(create.first()).toBeVisible();
      await expect(page.getByRole("heading", { name: "Your products" })).toBeVisible();
    }
  });
}

test("switching accounts keeps the previous admin profile out of history", async ({ page }) => {
  await signIn(page, "admin@example.test");
  await page.getByRole("link", { name: "Admin dashboard" }).click();
  await expect(page.getByRole("heading", { name: "Welcome back, Admin." })).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/login");
  await signIn(page, "buyer@example.test");
  await page.goBack();
  await expect(page).toHaveURL("/account");
  await expect(page.getByText("buyer@example.test").filter({ visible: true })).toBeVisible();
  await expect(page.getByText("admin@example.test").filter({ visible: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Admin dashboard" })).toHaveCount(0);
});
