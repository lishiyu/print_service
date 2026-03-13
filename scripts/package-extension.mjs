import { mkdir, rm } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const extensionDir = resolve(rootDir, "dist/extension");
const packageDir = resolve(rootDir, "dist/packages");
const zipPath = resolve(packageDir, "print-service-extension-chrome-store.zip");

await mkdir(packageDir, { recursive: true });
await rm(zipPath, { force: true });

await execFileAsync("zip", ["-r", zipPath, ".", "-x", "*.map"], {
  cwd: extensionDir
});

console.log(`Created ${zipPath}`);
