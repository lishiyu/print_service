import { chmod, mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import { dirname, resolve } from "node:path";
import process from "node:process";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);
const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = resolve(rootDir, "dist/native-host");
const templatePath = resolve(distDir, "com.print_service.native_host.template.json");
const unixLauncherPath = resolve(distDir, "launch-native-host");
const windowsLauncherPath = resolve(distDir, "launch-native-host.cmd");

const extensionId = getRequiredArg("extension-id");

await mkdir(distDir, { recursive: true });
const template = JSON.parse(await readFile(templatePath, "utf8"));
const targetManifest = JSON.stringify(
  {
    ...template,
    allowed_origins: [`chrome-extension://${extensionId}/`],
    path: process.platform === "win32" ? windowsLauncherPath : unixLauncherPath
  },
  null,
  2
);

if (process.platform !== "win32") {
  await chmod(unixLauncherPath, 0o755);
}

const manifestInstallPath = resolve(getManifestDirectory(), "com.print_service.native_host.json");
await mkdir(dirname(manifestInstallPath), { recursive: true });
await writeFile(manifestInstallPath, `${targetManifest}\n`, "utf8");

if (process.platform === "win32") {
  await execFileAsync("reg", [
    "add",
    "HKCU\\Software\\Google\\Chrome\\NativeMessagingHosts\\com.print_service.native_host",
    "/ve",
    "/t",
    "REG_SZ",
    "/d",
    manifestInstallPath,
    "/f"
  ]);
}

console.log(`Installed manifest at ${manifestInstallPath}`);

function getRequiredArg(name) {
  const found = process.argv
    .slice(2)
    .find((argument) => argument.startsWith(`--${name}=`));

  if (!found) {
    throw new Error(`Missing required argument --${name}=...`);
  }

  return found.slice(name.length + 3);
}

function getManifestDirectory() {
  if (process.platform === "darwin") {
    return resolve(
      os.homedir(),
      "Library/Application Support/Google/Chrome/NativeMessagingHosts"
    );
  }

  if (process.platform === "win32") {
    return resolve(
      process.env.LOCALAPPDATA ?? os.homedir(),
      "Google/Chrome/User Data/NativeMessagingHosts"
    );
  }

  return resolve(os.homedir(), ".config/google-chrome/NativeMessagingHosts");
}
