import { expect, test } from "@playwright/test";
import { signIn } from "./sign-in";

test("admin recovers the user directory and can open the seller directory", async ({ page }) => {
  await signIn(page, "admin@example.test");
  await page.route("**/api/admin/users?*", route => route.fulfill({ json: { data: {}, meta: {} } }), { times: 1 });
  await page.goto("/admin/users");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("row").filter({ hasText: "buyer@example.test" })).toBeVisible();
  await page.goto("/admin/seller-requests");
  await expect(page.getByRole("row").filter({ hasText: "pending@example.test" })).toBeVisible();
});

test("an expired admin request clears the session view and returns to login", async ({ page }) => {
  await signIn(page, "admin@example.test");
  await page.route("**/api/admin/users?*", route => route.fulfill({ status: 401, json: { message: "Expired" } }));
  await page.goto("/admin/users");
  await expect(page).toHaveURL("/login");
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
});
