import { cp, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = resolve(rootDir, "assets/extension/manifest.json");
const destination = resolve(rootDir, "dist/extension/manifest.json");
const iconsSource = resolve(rootDir, "assets/extension/icons");
const iconsDestination = resolve(rootDir, "dist/extension/icons");

await mkdir(dirname(destination), { recursive: true });
await cp(source, destination);
await mkdir(iconsDestination, { recursive: true });
await cp(iconsSource, iconsDestination, { recursive: true });
