import { cp, mkdir, rm } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourceDir = resolve(rootDir, "src/landing");
const distDir = resolve(rootDir, "dist/landing");
const imagesDir = resolve(distDir, "images");
const screenshotDir = resolve(rootDir, "assets/store/screenshots");

await rm(distDir, { force: true, recursive: true });
await mkdir(imagesDir, { recursive: true });

await cp(sourceDir, distDir, { recursive: true });
await cp(screenshotDir, imagesDir, { recursive: true });

console.log(`Built static landing site at ${distDir}`);
