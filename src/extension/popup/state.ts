import { DEFAULT_PREFERENCES } from "../../shared/storage";
import type { AppBootstrapResponse } from "../../shared/extension_messages";
import type {
  PrintFailureResult,
  PrintMode,
  PrintOrder,
  PrintSubmissionResult
} from "../../shared/types";

export interface PopupFormState {
  fileLabel: string;
  hostBadge: string;
  mode: PrintMode;
  order: PrintOrder;
  printer: string;
}

export function derivePopupFormState(
  bootstrap: AppBootstrapResponse
): PopupFormState {
  return {
    fileLabel: "尚未选择 PDF",
    hostBadge: bootstrap.hostInfo ? "已连接本地宿主" : "宿主未连接",
    mode: bootstrap.preferences.defaultMode ?? DEFAULT_PREFERENCES.defaultMode,
    order: bootstrap.preferences.defaultOrder ?? DEFAULT_PREFERENCES.defaultOrder,
    printer:
      bootstrap.preferences.defaultPrinter ||
      bootstrap.printers.find((printer) => printer.isDefault)?.name ||
      bootstrap.printers[0]?.name ||
      ""
  };
}

export function formatResult(
  result: PrintSubmissionResult | PrintFailureResult | null | undefined
): string {
  if (!result) {
    return "等待提交...";
  }

  if ("reason" in result && result.reason) {
    return `状态: ${result.state}\n原因: ${result.reason}\n任务: ${result.jobId ?? "-"}`;
  }

  if (!("printer" in result)) {
    return `状态: ${result.state}\n任务: ${result.jobId ?? "-"}`;
  }

  return [
    `状态: ${result.state}`,
    `任务: ${result.jobId}`,
    `打印机: ${result.printer}`,
    `模式: ${result.mode}`,
    `顺序: ${result.order}`,
    `耗时: ${result.durationMs}ms`
  ].join("\n");
}
