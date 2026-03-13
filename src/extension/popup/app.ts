import { DEFAULT_PREFERENCES } from "../../shared/storage";
import type { PrintMode, PrintOrder } from "../../shared/types";
import { sendRuntimeMessage } from "../runtime_client";
import { derivePopupFormState, formatResult } from "./state";

interface PopupElements {
  fileInput: HTMLInputElement;
  fileLabel: HTMLElement;
  hostBadge: HTMLElement;
  orderInputs: NodeListOf<HTMLInputElement>;
  printerSelect: HTMLSelectElement;
  resultBox: HTMLElement;
  statusLine: HTMLElement;
  submitButton: HTMLButtonElement;
  refreshButton: HTMLButtonElement;
  optionsButton: HTMLButtonElement;
  jobNameInput: HTMLInputElement;
  modeInputs: NodeListOf<HTMLInputElement>;
}

export function bootstrapPopup(): void {
  const elements = getElements();

  elements.fileInput.addEventListener("change", () => {
    const file = elements.fileInput.files?.[0];
    elements.fileLabel.textContent = file?.name ?? "尚未选择 PDF";
  });

  elements.refreshButton.addEventListener("click", () => {
    void refreshPrinters(elements).catch((error) => {
      setStatus(elements, error instanceof Error ? error.message : "刷新打印机失败");
    });
  });

  elements.optionsButton.addEventListener("click", () => {
    void chrome.runtime.openOptionsPage();
  });

  elements.submitButton.addEventListener("click", () => {
    void submit(elements);
  });

  void initialize(elements).catch((error) => {
    setStatus(elements, error instanceof Error ? error.message : "初始化失败");
  });
}

async function initialize(elements: PopupElements): Promise<void> {
  setStatus(elements, "正在加载扩展状态...");
  const bootstrap = await sendRuntimeMessage("app.bootstrap", {
    includePrinters: true
  });
  const state = derivePopupFormState(bootstrap);

  elements.fileLabel.textContent = state.fileLabel;
  elements.hostBadge.textContent = state.hostBadge;
  elements.resultBox.textContent = formatResult(bootstrap.preferences.recentResult);
  setModeValue(elements.modeInputs, state.mode);
  setOrderValue(elements.orderInputs, state.order);
  fillPrinters(elements.printerSelect, bootstrap.printers, state.printer);
  if (!bootstrap.hostInfo) {
    setStatus(elements, "未检测到本地宿主");
    return;
  }

  setStatus(
    elements,
    bootstrap.printers.length > 0 ? "宿主连接正常" : "宿主连接正常，但当前系统没有已添加打印机"
  );
}

async function refreshPrinters(elements: PopupElements): Promise<void> {
  setStatus(elements, "正在刷新打印机...");
  const response = await sendRuntimeMessage("printers.refresh", {});
  fillPrinters(
    elements.printerSelect,
    response.printers,
    elements.printerSelect.value || DEFAULT_PREFERENCES.defaultPrinter
  );
  setStatus(
    elements,
    response.printers.length > 0
      ? `已加载 ${response.printers.length} 台打印机`
      : "当前系统没有已添加打印机"
  );
}

async function submit(elements: PopupElements): Promise<void> {
  const file = elements.fileInput.files?.[0];
  if (!file) {
    setStatus(elements, "请先选择一个 PDF 文件");
    return;
  }
  if (!elements.printerSelect.value) {
    setStatus(elements, "请先连接宿主并选择打印机");
    return;
  }

  elements.submitButton.disabled = true;
  setStatus(elements, "正在上传 PDF 并等待打印完成...");
  elements.resultBox.textContent = "处理中...";

  try {
    const result = await sendRuntimeMessage("print.submit", {
      fileBytes: await file.arrayBuffer(),
      request: {
        fileName: file.name,
        jobName: elements.jobNameInput.value.trim() || undefined,
        mode: getCheckedValue(elements.modeInputs),
        order: getCheckedValue(elements.orderInputs),
        pollIntervalMs: 1000,
        printer: elements.printerSelect.value,
        timeoutMs: 10 * 60 * 1000
      }
    });

    elements.resultBox.textContent = formatResult(result);
    setStatus(elements, result.state === "completed" ? "打印已完成" : `打印结束: ${result.state}`);
  } catch (error) {
    const reason = error instanceof Error ? error.message : "提交失败";
    elements.resultBox.textContent = `状态: 失败\n原因: ${reason}`;
    setStatus(elements, `打印失败: ${reason}`);
  } finally {
    elements.submitButton.disabled = false;
  }
}

function getElements(): PopupElements {
  return {
    fileInput: getById<HTMLInputElement>("fileInput"),
    fileLabel: getById("fileLabel"),
    hostBadge: getById("hostBadge"),
    jobNameInput: getById<HTMLInputElement>("jobName"),
    modeInputs: document.querySelectorAll<HTMLInputElement>('input[name="mode"]'),
    optionsButton: getById<HTMLButtonElement>("optionsButton"),
    orderInputs: document.querySelectorAll<HTMLInputElement>('input[name="order"]'),
    printerSelect: getById<HTMLSelectElement>("printerSelect"),
    refreshButton: getById<HTMLButtonElement>("refreshPrinters"),
    resultBox: getById("resultBox"),
    statusLine: getById("statusLine"),
    submitButton: getById<HTMLButtonElement>("submitButton")
  };
}

function getById<TElement extends HTMLElement = HTMLElement>(id: string): TElement {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`Missing element: ${id}`);
  }
  return element as TElement;
}

function fillPrinters(
  select: HTMLSelectElement,
  printers: Array<{ displayName?: string; isDefault?: boolean; name: string }>,
  preferredPrinter: string
) {
  select.innerHTML = "";
  if (printers.length === 0) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "未检测到打印机";
    option.selected = true;
    select.appendChild(option);
    return;
  }

  for (const printer of printers) {
    const option = document.createElement("option");
    option.value = printer.name;
    const label =
      printer.displayName && printer.displayName !== printer.name
        ? `${printer.displayName} (${printer.name})`
        : printer.name;
    option.textContent = printer.isDefault ? `${label} · 默认` : label;
    if (printer.name === preferredPrinter) {
      option.selected = true;
    }
    select.appendChild(option);
  }
}

function setModeValue(inputs: NodeListOf<HTMLInputElement>, value: PrintMode): void {
  for (const input of inputs) {
    input.checked = input.value === value;
  }
}

function setOrderValue(inputs: NodeListOf<HTMLInputElement>, value: PrintOrder): void {
  for (const input of inputs) {
    input.checked = input.value === value;
  }
}

function getCheckedValue<TValue extends string>(
  inputs: NodeListOf<HTMLInputElement>
): TValue {
  const checked = Array.from(inputs).find((input) => input.checked);
  if (!checked) {
    throw new Error("Required radio button is not selected");
  }
  return checked.value as TValue;
}

function setStatus(elements: PopupElements, message: string): void {
  elements.statusLine.textContent = message;
}
