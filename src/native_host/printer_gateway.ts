import { execFile } from "node:child_process";
import process from "node:process";
import { promisify } from "node:util";

import { PrintServiceError } from "../shared/errors";
import type {
  CommandDiagnostic,
  DiagnosticLogEntry,
  NativeHostDiagnostics,
  PrinterInfo
} from "../shared/types";
import { NATIVE_HOST_NAME } from "../shared/types";

const execFileAsync = promisify(execFile);

export interface PrinterGateway {
  listPrinters(): Promise<PrinterInfo[]>;
  printerExists(printerName: string): Promise<boolean>;
  printFile(input: {
    printerName: string;
    filePath: string;
    jobName: string;
  }): Promise<void>;
}

interface PrinterHandle {
  driverName?: string;
  isDefault?: boolean;
  name: string;
  printFile: (filePath: string, options?: Record<string, string>) => Promise<void>;
  systemName?: string;
  uri?: string;
}

interface PrinterModule {
  getAllPrinters: () => PrinterHandle[];
  getPrinterByName: (printerName: string) => PrinterHandle | null;
}

interface MacSystemProfilerPrinter {
  _name?: string;
  default?: string;
  ppd?: string;
  status?: string;
  uri?: string;
}

async function loadPrinterModule(): Promise<PrinterModule> {
  try {
    return await import("@printers/printers");
  } catch (error) {
    throw new PrintServiceError(
      "submission-failed",
      error instanceof Error ? `Failed to load @printers/printers: ${error.message}` : "Failed to load printer library"
    );
  }
}

async function runCommand(file: string, args: string[]): Promise<string> {
  try {
    const { stdout } = await execFileAsync(file, args, {
      encoding: "utf8"
    });
    return stdout;
  } catch (error) {
    throw new PrintServiceError(
      "submission-failed",
      error instanceof Error ? error.message : `Failed to run command: ${file}`
    );
  }
}

async function runCommandDiagnostic(
  file: string,
  args: string[]
): Promise<CommandDiagnostic> {
  try {
    const { stdout, stderr } = await execFileAsync(file, args, {
      encoding: "utf8"
    });
    return {
      ok: true,
      stderr,
      stdout
    };
  } catch (error) {
    const commandError =
      error instanceof Error ? error.message : `Failed to run command: ${file}`;
    const maybeExecError = error as {
      stderr?: string;
      stdout?: string;
    };

    return {
      error: commandError,
      ok: false,
      stderr: maybeExecError.stderr,
      stdout: maybeExecError.stdout
    };
  }
}

export function parseLpstatNames(stdout: string): string[] {
  return stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function parseLpstatDevices(stdout: string): Array<{ name: string; uri?: string }> {
  return stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .flatMap((line) => {
      const match =
        line.match(/^device for ([^:]+):\s*(.+)$/i) ??
        line.match(/^用于(.+)的设备：\s*(.+)$/);

      if (!match) {
        return [];
      }

      return [
        {
          name: match[1]?.trim() ?? "",
          uri: match[2]?.trim() ?? undefined
        }
      ];
    })
    .filter((item) => Boolean(item.name));
}

export function parseLpstatDefault(stdout: string): string | null {
  const trimmed = stdout.trim();
  if (!trimmed) {
    return null;
  }

  const englishMatch = trimmed.match(/system default destination:\s*(.+)$/i);
  if (englishMatch?.[1]) {
    return englishMatch[1].trim();
  }

  const chineseMatch = trimmed.match(/默认.*?:\s*(.+)$/);
  if (chineseMatch?.[1]) {
    return chineseMatch[1].trim();
  }

  return null;
}

export function parseSystemProfilerPrinters(stdout: string): PrinterInfo[] {
  const payload = JSON.parse(stdout) as {
    SPPrintersDataType?: MacSystemProfilerPrinter[];
  };
  const items = payload.SPPrintersDataType ?? [];

  return items
    .filter((item) => Boolean(item._name))
    .map((item) => ({
      displayName: item._name?.trim(),
      driverName: item.ppd ?? undefined,
      isDefault: item.default === "yes",
      name: item._name!.trim(),
      systemName: item.status ?? undefined,
      uri: item.uri ?? undefined
    }));
}

export function parseWindowsPrinters(stdout: string): PrinterInfo[] {
  const trimmed = stdout.trim();
  if (!trimmed) {
    return [];
  }

  const payload = JSON.parse(trimmed) as
    | Array<{
        Default?: boolean;
        DriverName?: string;
        Name?: string;
        PortName?: string;
      }>
    | {
        Default?: boolean;
        DriverName?: string;
        Name?: string;
        PortName?: string;
      };

  const items = Array.isArray(payload) ? payload : [payload];
  return items
    .filter((item) => Boolean(item.Name))
    .map((item) => ({
      driverName: item.DriverName ?? undefined,
      isDefault: Boolean(item.Default),
      name: item.Name!.trim(),
      systemName: item.PortName ?? undefined
    }))
    .sort((left, right) => left.name.localeCompare(right.name, "zh-CN"));
}

async function listMacPrinters(): Promise<PrinterInfo[]> {
  const names = parseLpstatNames(await runCommand("lpstat", ["-e"]));
  const devices = parseLpstatDevices(await runCommand("lpstat", ["-v"]));
  const defaultPrinter = parseLpstatDefault(await runCommand("lpstat", ["-d"]));

  let profilerPrinters: PrinterInfo[] = [];
  try {
    profilerPrinters = parseSystemProfilerPrinters(
      await runCommand("system_profiler", ["SPPrintersDataType", "-json"])
    );
  } catch {
    profilerPrinters = [];
  }

  const profilerByUri = new Map(
    profilerPrinters.filter((printer) => printer.uri).map((printer) => [printer.uri!, printer])
  );

  return names
    .map((name) => {
      const device = devices.find((entry) => entry.name === name);
      const profiler = device?.uri ? profilerByUri.get(device.uri) : undefined;

      return {
        displayName: profiler?.displayName,
        driverName: profiler?.driverName,
        isDefault: defaultPrinter === name || profiler?.isDefault === true,
        name,
        systemName: profiler?.systemName,
        uri: device?.uri ?? profiler?.uri
      };
    })
    .sort((left, right) => {
      const leftLabel = left.displayName ?? left.name;
      const rightLabel = right.displayName ?? right.name;
      return leftLabel.localeCompare(rightLabel, "zh-CN");
    });
}

async function listLinuxPrinters(): Promise<PrinterInfo[]> {
  const names = parseLpstatNames(await runCommand("lpstat", ["-e"]));
  const devices = parseLpstatDevices(await runCommand("lpstat", ["-v"]));
  const defaultPrinter = parseLpstatDefault(await runCommand("lpstat", ["-d"]));

  return names
    .map((name) => {
      const device = devices.find((entry) => entry.name === name);
      return {
        isDefault: defaultPrinter === name,
        name,
        uri: device?.uri
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name, "zh-CN"));
}

async function listWindowsPrinters(): Promise<PrinterInfo[]> {
  const script =
    "Get-Printer | Select-Object Name,DriverName,PortName,Default | ConvertTo-Json -Compress";
  return parseWindowsPrinters(
    await runCommand("powershell.exe", ["-NoProfile", "-Command", script])
  );
}

export async function listSystemPrinters(): Promise<PrinterInfo[]> {
  if (process.platform === "win32") {
    return listWindowsPrinters();
  }

  if (process.platform === "darwin") {
    return listMacPrinters();
  }

  if (process.platform === "linux") {
    return listLinuxPrinters();
  }

  return [];
}

function mapLibraryPrinters(printers: PrinterHandle[]): PrinterInfo[] {
  return printers
    .map((printer) => ({
      driverName: printer.driverName ?? undefined,
      isDefault: Boolean((printer as { isDefault?: boolean }).isDefault),
      name: printer.name,
      systemName: printer.systemName ?? undefined,
      uri: printer.uri ?? undefined
    }))
    .sort((left, right) => left.name.localeCompare(right.name, "zh-CN"));
}

export async function collectNativeHostDiagnostics(): Promise<NativeHostDiagnostics> {
  const logs: DiagnosticLogEntry[] = [];
  const commands: Record<string, CommandDiagnostic> = {};

  const addLog = (
    level: DiagnosticLogEntry["level"],
    message: string,
    details?: string
  ) => {
    logs.push({
      details,
      level,
      message,
      source: "native-host",
      timestamp: new Date().toISOString()
    });
  };

  const runAndStore = async (key: string, file: string, args: string[]) => {
    const result = await runCommandDiagnostic(file, args);
    commands[key] = result;
    addLog(
      result.ok ? "info" : "error",
      `Executed ${file} ${args.join(" ")}`,
      result.ok ? result.stdout?.slice(0, 4000) : result.error
    );
    return result;
  };

  let systemPrinters: PrinterInfo[] = [];
  let libraryPrinters: PrinterInfo[] = [];

  if (process.platform === "darwin") {
    await runAndStore("lpstat_e", "lpstat", ["-e"]);
    await runAndStore("lpstat_d", "lpstat", ["-d"]);
    await runAndStore("lpstat_v", "lpstat", ["-v"]);
    await runAndStore("system_profiler_printers", "system_profiler", [
      "SPPrintersDataType",
      "-json"
    ]);
  } else if (process.platform === "linux") {
    await runAndStore("lpstat_e", "lpstat", ["-e"]);
    await runAndStore("lpstat_d", "lpstat", ["-d"]);
    await runAndStore("lpstat_v", "lpstat", ["-v"]);
  } else if (process.platform === "win32") {
    await runAndStore("powershell_get_printer", "powershell.exe", [
      "-NoProfile",
      "-Command",
      "Get-Printer | Select-Object Name,DriverName,PortName,Default | ConvertTo-Json -Compress"
    ]);
  }

  try {
    systemPrinters = await listSystemPrinters();
    addLog("info", `System printer probe found ${systemPrinters.length} printers`);
  } catch (error) {
    addLog(
      "error",
      "System printer probe failed",
      error instanceof Error ? error.message : "Unknown error"
    );
  }

  try {
    const printerModule = await loadPrinterModule();
    libraryPrinters = mapLibraryPrinters(printerModule.getAllPrinters());
    addLog("info", `Library printer probe found ${libraryPrinters.length} printers`);
  } catch (error) {
    addLog(
      "error",
      "Library printer probe failed",
      error instanceof Error ? error.message : "Unknown error"
    );
  }

  return {
    commands,
    hostName: NATIVE_HOST_NAME,
    hostVersion: "0.1.0",
    libraryPrinters,
    logs,
    platform: process.platform,
    systemPrinters
  };
}

export class PrintersJsGateway implements PrinterGateway {
  async listPrinters(): Promise<PrinterInfo[]> {
    try {
      const systemPrinters = await listSystemPrinters();
      if (systemPrinters.length > 0) {
        return systemPrinters;
      }
    } catch {
      // Fall back to the library if direct system inspection is unavailable.
    }

    const printers = (await loadPrinterModule()).getAllPrinters();
    return mapLibraryPrinters(printers);
  }

  async printerExists(printerName: string): Promise<boolean> {
    try {
      const printers = await listSystemPrinters();
      if (printers.length > 0) {
        return printers.some((printer) => printer.name === printerName);
      }
    } catch {
      // Fall back to the library lookup if direct system inspection is unavailable.
    }

    const printer = (await loadPrinterModule()).getPrinterByName(printerName);
    return printer !== null;
  }

  async printFile(input: {
    printerName: string;
    filePath: string;
    jobName: string;
  }): Promise<void> {
    if (process.platform === "darwin" || process.platform === "linux") {
      try {
        await runCommand("lp", [
          "-d",
          input.printerName,
          "-t",
          input.jobName,
          input.filePath
        ]);
        return;
      } catch (error) {
        if (error instanceof PrintServiceError) {
          throw new PrintServiceError("submission-failed", error.message);
        }
        throw error;
      }
    }

    const printerModule = await loadPrinterModule();
    const printer = printerModule.getPrinterByName(input.printerName);

    if (!printer) {
      throw new PrintServiceError("printer-not-found", `Printer not found: ${input.printerName}`);
    }

    try {
      await printer.printFile(input.filePath, {
        job_name: input.jobName
      });
    } catch (error) {
      throw new PrintServiceError(
        "submission-failed",
        error instanceof Error ? error.message : "Print job submission failed"
      );
    }
  }
}
