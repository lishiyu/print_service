import { describe, expect, test } from "vitest";

import { PrintServiceError } from "../../src/shared/errors";
import { validatePrintRequest } from "../../src/shared/validation";

describe("validatePrintRequest", () => {
  test("accepts a valid request", () => {
    expect(() =>
      validatePrintRequest({
        fileName: "demo.pdf",
        mode: "odd",
        order: "asc",
        pollIntervalMs: 1000,
        printer: "Brother",
        timeoutMs: 5000
      })
    ).not.toThrow();
  });

  test("rejects invalid mode", () => {
    expect(() =>
      validatePrintRequest({
        fileName: "demo.pdf",
        mode: "broken" as "odd",
        order: "asc",
        pollIntervalMs: 1000,
        printer: "Brother",
        timeoutMs: 5000
      })
    ).toThrowError(PrintServiceError);
  });

  test("rejects non-pdf files", () => {
    expect(() =>
      validatePrintRequest({
        fileName: "demo.txt",
        mode: "odd",
        order: "asc",
        pollIntervalMs: 1000,
        printer: "Brother",
        timeoutMs: 5000
      })
    ).toThrowError("fileName must end with .pdf");
  });
});
