import { execFileSync, spawn } from "node:child_process";
import { generateKeyPairSync, randomBytes } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Never reuse application credentials, cached configuration or an existing database.
const cwd = fileURLToPath(new URL("../../../backend/", import.meta.url));
const directory = mkdtempSync(join(tmpdir(), "asone-browser-"));
process.on("exit", () => rmSync(directory, { recursive: true, force: true }));
const keys = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { format: "pem", type: "pkcs8" },
  publicKeyEncoding: { format: "pem", type: "spki" },
});
const env = {
  PATH: process.env.PATH,
  APP_ENV: "testing",
  APP_CONFIG_CACHE: join(directory, "config.php"),
  APP_KEY: "base64:" + randomBytes(32).toString("base64"),
  APP_DEBUG: "false",
  APP_URL: "http://127.0.0.1:8210",
  ASSET_DISK: "local",
  LARAVEL_STORAGE_PATH: join(directory, "storage"),
  DB_CONNECTION: "sqlite",
  DB_DATABASE: join(directory, "browser.sqlite"),
  DB_URL: "",
  PASSPORT_CONNECTION: "sqlite",
  PASSPORT_PRIVATE_KEY: keys.privateKey,
  PASSPORT_PUBLIC_KEY: keys.publicKey,
  CACHE_STORE: "array",
  SESSION_DRIVER: "array",
  QUEUE_CONNECTION: "sync",
  LOG_CHANNEL: "stderr",
  BCRYPT_ROUNDS: "4",
};
mkdirSync(join(env.LARAVEL_STORAGE_PATH, "framework/views"), { recursive: true });
writeFileSync(env.DB_DATABASE, "");
const seed = fileURLToPath(new URL("seed.php", import.meta.url));
execFileSync("php", [seed], { cwd, env, stdio: "inherit" });
const server = spawn("php", ["-d", "variables_order=EGPCS", "-d", "upload_max_filesize=250M", "-d", "post_max_size=260M", "-S", "127.0.0.1:8210", "public/index.php"], { cwd, env, stdio: "inherit" });
for (const signal of ["SIGTERM", "SIGINT"]) process.once(signal, () => server.kill(signal));
server.on("exit", (code) => { process.exitCode = code ?? 0; });
