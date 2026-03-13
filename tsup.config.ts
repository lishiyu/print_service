import { defineConfig } from "tsup";

export default defineConfig({
  banner: {
    js: "#!/usr/bin/env node"
  },
  clean: true,
  dts: true,
  entry: ["src/native_host/index.ts"],
  format: ["esm"],
  outDir: "dist/native-host",
  target: "node20"
});
