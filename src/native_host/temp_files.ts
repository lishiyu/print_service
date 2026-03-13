import { mkdir, writeFile } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import { tmpdir } from "node:os";

const TEMP_ROOT = join(tmpdir(), "print-service-native-host");

export async function writeTempPdfFile(fileName: string, bytes: Uint8Array): Promise<string> {
  await mkdir(TEMP_ROOT, { recursive: true });
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
  const cleanBase = basename(fileName, extname(fileName)).replace(/[^a-zA-Z0-9-_]+/g, "-") || "print-job";
  const filePath = join(TEMP_ROOT, `${cleanBase}-${suffix}.pdf`);

  await writeFile(filePath, bytes);
  return filePath;
}
