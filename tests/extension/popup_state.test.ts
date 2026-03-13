import { describe, expect, test } from "vitest";

import { derivePopupFormState, formatResult } from "../../src/extension/popup/state";

describe("popup state helpers", () => {
  test("prefers stored printer over discovered printers", () => {
    const state = derivePopupFormState({
      hostInfo: {
        connected: true,
        hostName: "com.print_service.native_host",
        hostVersion: "0.1.0",
        platform: "darwin"
      },
      preferences: {
        defaultMode: "even",
        defaultOrder: "desc",
        defaultPrinter: "Brother",
        recentResult: null
      },
      printers: [{ isDefault: true, name: "Office" }]
    });

    expect(state.printer).toBe("Brother");
    expect(state.mode).toBe("even");
    expect(state.order).toBe("desc");
  });

  test("formats successful results for display", () => {
    const output = formatResult({
      durationMs: 420,
      jobId: 12,
      mode: "odd",
      order: "asc",
      printer: "Office",
      state: "completed"
    });

    expect(output).toContain("状态: completed");
    expect(output).toContain("任务: 12");
    expect(output).toContain("打印机: Office");
  });

  test("formats error results for display", () => {
    const output = formatResult({
      jobId: null,
      reason: "Printer not found",
      state: "printer-not-found"
    });

    expect(output).toContain("状态: printer-not-found");
    expect(output).toContain("原因: Printer not found");
  });
});
