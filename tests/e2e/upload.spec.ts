import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { signIn } from "./sign-in";

async function openLibrary(page: Page) {
  await signIn(page, "active@example.test");
  await page.goto("/seller/assets");
  const name = randomUUID() + ".txt";
  await expect(page.getByLabel("Library file")).toBeEnabled();
  await page.getByLabel("Library file").setInputFiles({
    name,
    mimeType: "text/plain",
    buffer: Buffer.from("Hello world!"),
  });
  return name;
}

test("cancel a PUT and reuse the same signed ticket", async ({ page }) => {
  const name = await openLibrary(page);
  let initiations = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/assets/initiate")) initiations++;
  });
  const started = Promise.withResolvers<void>();
  const release = Promise.withResolvers<void>();
  await page.route(
    "**/assets/*/upload?*",
    async (route) => {
      started.resolve();
      await release.promise;
      await route.abort();
    },
    { times: 1 },
  );
  await page.getByRole("button", { name: "Upload file" }).click();
  await started.promise;
  await page.getByRole("button", { name: "Cancel upload" }).click();
  release.resolve();
  await expect(page.getByText(/Upload cancelled/)).toBeVisible();
  await page.getByRole("button", { name: "Retry upload" }).click();
  await expect(page.getByText(/Your file is ready/)).toBeVisible();
  await expect(page.getByText(name, { exact: true })).toBeVisible();
  expect(initiations).toBe(1);
});

test("completion cannot be cancelled and a 503 retry sends no second PUT", async ({ page }) => {
  const name = await openLibrary(page);
  let puts = 0;
  page.on("request", (request) => {
    if (request.method() === "PUT") puts++;
  });
  const release = Promise.withResolvers<void>();
  await page.route(
    "**/assets/*/complete",
    async (route) => {
      await release.promise;
      await route.fulfill({ status: 503, json: { message: "Temporarily unavailable" } });
    },
    { times: 1 },
  );
  await page.getByRole("button", { name: "Upload file" }).click();
  await expect(page.getByText("Processing your file…")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel upload" })).toBeDisabled();
  release.resolve();
  await page.getByRole("button", { name: "Retry processing" }).click();
  await expect(page.getByText(/Your file is ready/)).toBeVisible();
  await expect(page.getByText(name, { exact: true })).toBeVisible();
  expect(puts).toBe(1);
});

test("stopping a multipart request refreshes attachments already saved by Laravel", async ({
  page,
}) => {
  await signIn(page, "active@example.test");
  await page.goto("/seller/products");
  await page.getByRole("link", { name: "Manage" }).click();
  const title = randomUUID();
  await page.getByLabel("Content title").fill(title);
  await page.getByLabel("File", { exact: true }).setInputFiles({
    name: "lesson.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4\n%%EOF"),
  });
  const saved = Promise.withResolvers<number>();
  const release = Promise.withResolvers<void>();
  await page.route("**/seller/products/*/assets", async (route) => {
    const response = await route.fetch();
    saved.resolve(response.status());
    await release.promise;
    await route.abort();
  });
  await page.getByRole("button", { name: "Upload content" }).click();
  expect(await saved.promise).toBe(201);
  await expect(page.getByRole("button", { name: "Uploading…" })).toBeDisabled();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  release.resolve();
  await expect(page.getByText(/server may have received/)).toBeVisible();
  await expect(page.getByText(title, { exact: true })).toBeVisible();
});

for (const name of ["pixel.png", "silence.mp3", "notes.zip"]) {
  test("upload and retrieve product content " + name, async ({ page }) => {
    await signIn(page, "active@example.test");
    await page.goto("/seller/products");
    await page.getByRole("link", { name: "Manage" }).click();
    const title = randomUUID();
    await page.getByLabel("Content title").fill(title);
    await expect(page.getByText(/MP3 30 MiB/)).toBeVisible();
    const path = "tests/fixtures/" + name;
    await page.getByLabel("File", { exact: true }).setInputFiles(path);
    await page.getByRole("button", { name: "Upload content" }).click();
    await page.getByRole("button", { name: "Preview " + title }).click();
    const dialog = page.getByRole("dialog");
    if (name.endsWith(".png")) {
      await expect(dialog.getByRole("img")).toHaveJSProperty("naturalWidth", 1);
    } else if (name.endsWith(".mp3")) {
      const player = dialog.locator("audio");
      await player.evaluate((el) => (el as HTMLAudioElement).play());
      await expect
        .poll(() => player.evaluate((el) => (el as HTMLAudioElement).currentTime))
        .toBeGreaterThan(0);
    } else {
      await expect(dialog.getByText("ZIP archive available for download.")).toBeVisible();
      await expect(dialog.locator("audio,video,img")).toHaveCount(0);
    }
    const downloading = page.waitForEvent("download");
    await dialog.getByRole("link", { name: "Download file" }).click();
    const download = await downloading;
    expect(download.suggestedFilename()).toMatch(new RegExp("\\." + name.split(".")[1] + "$"));
    expect(await readFile(await download.path())).toEqual(await readFile(path));
  });
}
