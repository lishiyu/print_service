import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig } from "vite";

const ROOT_DIR = dirname(fileURLToPath(import.meta.url));
const EXTENSION_ROOT = resolve(ROOT_DIR, "src/extension");

export default defineConfig({
  root: EXTENSION_ROOT,
  publicDir: false,
  build: {
    emptyOutDir: true,
    outDir: resolve(ROOT_DIR, "dist/extension"),
    sourcemap: true,
    rollupOptions: {
      input: {
        background: resolve(EXTENSION_ROOT, "background.ts"),
        "options/index": resolve(EXTENSION_ROOT, "options/index.html"),
        "popup/index": resolve(EXTENSION_ROOT, "popup/index.html")
      },
      output: {
        assetFileNames: "assets/[name]-[hash][extname]",
        chunkFileNames: "assets/[name]-[hash].js",
        entryFileNames: (chunkInfo) =>
          chunkInfo.name === "background" ? "background.js" : "assets/[name].js"
      }
    }
  }
});
