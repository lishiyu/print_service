import { sendRuntimeMessage } from "../runtime_client";
import type {
  DiagnosticLogEntry,
  ExtensionDiagnostics
} from "../../shared/types";

interface OptionsElements {
  defaultMode: HTMLSelectElement;
  defaultOrder: HTMLSelectElement;
  defaultPrinter: HTMLSelectElement;
  diagnoseButton: HTMLButtonElement;
  diagnosticOutput: HTMLTextAreaElement;
  extensionId: HTMLElement;
  hostDetails: HTMLElement;
  logOutput: HTMLTextAreaElement;
  refreshButton: HTMLButtonElement;
  saveButton: HTMLButtonElement;
  statusLine: HTMLElement;
}

export function bootstrapOptions(): void {
  const elements = getElements();
  elements.extensionId.textContent = chrome.runtime.id;

  elements.refreshButton.addEventListener("click", () => {
    void initialize(elements).catch((error) => {
      elements.statusLine.textContent = error instanceof Error ? error.message : "检测失败";
    });
  });

  elements.saveButton.addEventListener("click", () => {
    void saveDefaults(elements).catch((error) => {
      elements.statusLine.textContent = error instanceof Error ? error.message : "保存失败";
    });
  });

  elements.diagnoseButton.addEventListener("click", () => {
    void runDiagnostics(elements).catch((error) => {
      const message = error instanceof Error ? error.message : "诊断失败";
      elements.statusLine.textContent = message;
      elements.logOutput.value = message;
    });
  });

  void initialize(elements).catch((error) => {
    elements.statusLine.textContent = error instanceof Error ? error.message : "初始化失败";
  });
}

async function initialize(elements: OptionsElements): Promise<void> {
  elements.statusLine.textContent = "正在检测宿主...";
  const bootstrap = await sendRuntimeMessage("app.bootstrap", {
    includePrinters: true
  });

  fillSelect(
    elements.defaultPrinter,
    bootstrap.printers.map((printer) => ({
      displayName: printer.displayName,
      name: printer.name
    })),
    bootstrap.preferences.defaultPrinter
  );
  elements.defaultMode.value = bootstrap.preferences.defaultMode;
  elements.defaultOrder.value = bootstrap.preferences.defaultOrder;
  elements.hostDetails.textContent = bootstrap.hostInfo
    ? `已连接 ${bootstrap.hostInfo.hostName} · ${bootstrap.hostInfo.platform}`
    : `未连接本地宿主：${bootstrap.hostError?.reason ?? "unknown"}`;
  elements.statusLine.textContent = !bootstrap.hostInfo
    ? "请先安装原生宿主"
    : bootstrap.printers.length > 0
      ? "连接正常"
      : "连接正常，但当前系统没有已添加打印机";
}

async function runDiagnostics(elements: OptionsElements): Promise<void> {
  elements.statusLine.textContent = "正在收集诊断信息...";
  elements.diagnoseButton.disabled = true;

  try {
    const diagnostics = await sendRuntimeMessage("host.diagnostics", {});
    elements.diagnosticOutput.value = JSON.stringify(diagnostics.host, null, 2);
    elements.logOutput.value = formatLogs(diagnostics);
    elements.statusLine.textContent = "诊断完成，可复制下方日志继续排查";
  } finally {
    elements.diagnoseButton.disabled = false;
  }
}

async function saveDefaults(elements: OptionsElements): Promise<void> {
  await sendRuntimeMessage("preferences.save", {
    defaultMode: elements.defaultMode.value as "normal" | "odd" | "even",
    defaultOrder: elements.defaultOrder.value as "asc" | "desc",
    defaultPrinter: elements.defaultPrinter.value
  });
  elements.statusLine.textContent = "默认设置已保存";
}

function fillSelect(
  select: HTMLSelectElement,
  values: Array<{ displayName?: string; name: string }>,
  selected: string
): void {
  select.innerHTML = "";
  if (values.length === 0) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "未检测到打印机";
    option.selected = true;
    select.appendChild(option);
    return;
  }

  for (const value of values) {
    const option = document.createElement("option");
    option.value = value.name;
    option.textContent =
      value.displayName && value.displayName !== value.name
        ? `${value.displayName} (${value.name})`
        : value.name;
    option.selected = value.name === selected;
    select.appendChild(option);
  }
}

function getElements(): OptionsElements {
  return {
    defaultMode: requireElement<HTMLSelectElement>("defaultMode"),
    defaultOrder: requireElement<HTMLSelectElement>("defaultOrder"),
    defaultPrinter: requireElement<HTMLSelectElement>("defaultPrinter"),
    diagnoseButton: requireElement<HTMLButtonElement>("diagnoseButton"),
    diagnosticOutput: requireElement<HTMLTextAreaElement>("diagnosticOutput"),
    extensionId: requireElement("extensionId"),
    hostDetails: requireElement("hostDetails"),
    logOutput: requireElement<HTMLTextAreaElement>("logOutput"),
    refreshButton: requireElement<HTMLButtonElement>("refreshButton"),
    saveButton: requireElement<HTMLButtonElement>("saveButton"),
    statusLine: requireElement("statusLine")
  };
}

function formatLogs(diagnostics: ExtensionDiagnostics): string {
  const hostPrinterSummary = [
    `host.systemPrinters=${diagnostics.host.systemPrinters.length}`,
    `host.libraryPrinters=${diagnostics.host.libraryPrinters.length}`
  ].join(" ");

  const lines = [
    `[summary] ${hostPrinterSummary}`,
    "",
    "[background logs]"
  ];

  lines.push(...diagnostics.backgroundLogs.map(formatLogEntry));
  lines.push("", "[native-host logs]");
  lines.push(...diagnostics.host.logs.map(formatLogEntry));

  const commandEntries = Object.entries(diagnostics.host.commands);
  if (commandEntries.length > 0) {
    lines.push("", "[command outputs]");
    for (const [name, command] of commandEntries) {
      lines.push(`$ ${name} ok=${String(command.ok)}`);
      if (command.error) {
        lines.push(`error: ${command.error}`);
      }
      if (command.stdout) {
        lines.push(command.stdout);
      }
      if (command.stderr) {
        lines.push(`stderr: ${command.stderr}`);
      }
      lines.push("");
    }
  }

  return lines.join("\n");
}

function formatLogEntry(entry: DiagnosticLogEntry): string {
  return `${entry.timestamp} [${entry.source}] [${entry.level}] ${entry.message}${
    entry.details ? `\n${entry.details}` : ""
  }`;
}

function requireElement<TElement extends HTMLElement = HTMLElement>(id: string): TElement {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`Missing element: ${id}`);
  }
  return element as TElement;
}
