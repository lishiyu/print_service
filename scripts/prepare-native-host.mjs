import { chmod, mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = resolve(rootDir, "dist/native-host");
const unixLauncherPath = resolve(outDir, "launch-native-host");
const windowsLauncherPath = resolve(outDir, "launch-native-host.cmd");
const manifestTemplatePath = resolve(outDir, "com.print_service.native_host.template.json");
const nodePath = process.execPath;

await mkdir(outDir, { recursive: true });

await writeFile(
  unixLauncherPath,
  `#!/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
LOG_DIR="$HOME/Library/Logs"
LOG_FILE="$LOG_DIR/print-service-native-host.log"
mkdir -p "$LOG_DIR"
echo "$(date -u +%Y-%m-%dT%H:%M:%SZ) launcher start node=${nodePath}" >> "$LOG_FILE"
exec "${nodePath}" "$SCRIPT_DIR/index.js" 2>>"$LOG_FILE"
`,
  "utf8"
);
await chmod(unixLauncherPath, 0o755);

await writeFile(
  windowsLauncherPath,
  `@echo off
set SCRIPT_DIR=%~dp0
set LOG_FILE=%TEMP%\\print-service-native-host.log
echo launcher start node=${nodePath} >> "%LOG_FILE%"
"${nodePath}" "%SCRIPT_DIR%index.js" 2>> "%LOG_FILE%"
`,
  "utf8"
);

const manifestTemplate = {
  allowed_origins: ["chrome-extension://__EXTENSION_ID__/"],
  description: "Print Service Native Messaging Host",
  name: "com.print_service.native_host",
  path: "__HOST_PATH__",
  type: "stdio"
};

await writeFile(
  manifestTemplatePath,
  `${JSON.stringify(manifestTemplate, null, 2)}\n`,
  "utf8"
);
