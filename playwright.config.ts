import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3210";
const backend = "http://127.0.0.1:8210";

export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  use: { baseURL, browserName: "chromium" },
  webServer: [
    {
      command: "node tests/setup/backend.mjs",
      url: backend + "/up",
      gracefulShutdown: { signal: "SIGTERM", timeout: 5000 },
    },
    {
      command: "npm run start -- --hostname 127.0.0.1 --port 3210",
      url: baseURL + "/login",
      env: { FRONTEND_ORIGIN: baseURL, LARAVEL_API_URL: backend + "/api" },
    },
  ],
});
