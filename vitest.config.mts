import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    env: { FRONTEND_ORIGIN: "https://shop.test", LARAVEL_API_URL: "https://backend.test/api" },
    restoreMocks: true,
    unstubGlobals: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "json-summary"],
      include: ["app/**/*.{ts,tsx}", "components/**/*.tsx", "hooks/**/*.ts", "lib/**/*.ts"],
      exclude: ["app/lib/*-types.ts"],
      thresholds: {
        "app/lib/api/{errors,response}.ts": { lines: 95 },
        "app/lib/api/schemas/*.ts": { lines: 90 },
        "app/lib/upload-state.ts": { lines: 95 },
        "app/ui/{file-uploader.tsx,use-file-upload.ts}": { lines: 85 },
        "app/api/auth/**/route.ts": { lines: 90 },
        "app/lib/{client-api,laravel}.ts": { lines: 90 },
        "app/api/workspace/**/route.ts": { lines: 85 },
        "app/ui/{auth-form,account-controls,account-details,use-sign-in-redirect}.{ts,tsx}": { lines: 80 },
      },
    },
  },
});
