import { PDFDocument } from "pdf-lib";
import { describe, expect, test } from "vitest";

import type {
  NativePayloadMap,
  NativeResponseEnvelope,
  NativeResponseMap
} from "../../src/shared/protocol";
import { NativeHostService } from "../../src/native_host/native_host_service";

async function createPdfBytes(): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  document.addPage([100, 100]);
  document.addPage([120, 100]);
  return document.save();
}

class FakePrinterGateway {
  jobs: Array<{ filePath: string; jobName: string; printerName: string }> = [];

  async listPrinters() {
    return [{ isDefault: true, name: "Office" }];
  }

  async printerExists(printerName: string) {
    return printerName === "Office";
  }

  async printFile(input: {
    filePath: string;
    jobName: string;
    printerName: string;
  }) {
    this.jobs.push(input);
  }
}

async function send<TType extends keyof NativePayloadMap>(
  service: NativeHostService,
  envelope: {
    payload: NativePayloadMap[TType];
    requestId: string;
    type: TType;
  }
): Promise<NativeResponseEnvelope<NativeResponseMap[TType]>> {
  return service.handle(
    envelope as unknown as Parameters<NativeHostService["handle"]>[0]
  ) as Promise<NativeResponseEnvelope<NativeResponseMap[TType]>>;
}

describe("NativeHostService", () => {
  test("lists printers", async () => {
    const service = new NativeHostService(new FakePrinterGateway());

    const response = await send(service, {
      payload: {},
      requestId: "1",
      type: "printers.list"
    });

    expect(response.ok).toBe(true);
    if (response.ok) {
      expect(response.payload.printers[0]?.name).toBe("Office");
    }
  });

  test("accepts upload, queues print, and reports completion", async () => {
    const gateway = new FakePrinterGateway();
    const service = new NativeHostService(gateway);
    const fileBytes = await createPdfBytes();
    const base64 = Buffer.from(fileBytes).toString("base64");

    await send(service, {
      payload: {
        fileName: "demo.pdf",
        mimeType: "application/pdf",
        sessionId: "abc",
        totalBytes: fileBytes.byteLength
      },
      requestId: "start",
      type: "session.start"
    });
    await send(service, {
      payload: {
        chunkBase64: base64,
        index: 0,
        sessionId: "abc",
        totalChunks: 1
      },
      requestId: "chunk",
      type: "file.chunk"
    });
    await send(service, {
      payload: {
        sessionId: "abc"
      },
      requestId: "finish",
      type: "session.finish"
    });

    const queued = await send(service, {
      payload: {
        request: {
          fileName: "demo.pdf",
          mode: "normal",
          order: "asc",
          pollIntervalMs: 10,
          printer: "Office",
          timeoutMs: 1000
        },
        sessionId: "abc"
      },
      requestId: "print",
      type: "print.submit"
    });

    expect(queued.ok).toBe(true);
    if (!queued.ok) {
      return;
    }

    expect(queued.payload.state).toBe("pending");

    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });

    const status = await send(service, {
      payload: {
        jobId: queued.payload.jobId
      },
      requestId: "status",
      type: "job.status"
    });

    expect(status.ok).toBe(true);
    if (status.ok) {
      expect(status.payload.state).toBe("completed");
    }
    expect(gateway.jobs).toHaveLength(1);
  });

  test("returns printer-not-found when the target printer does not exist", async () => {
    const service = new NativeHostService(new FakePrinterGateway());
    const fileBytes = await createPdfBytes();
    const base64 = Buffer.from(fileBytes).toString("base64");

    await send(service, {
      payload: {
        fileName: "demo.pdf",
        mimeType: "application/pdf",
        sessionId: "missing-printer",
        totalBytes: fileBytes.byteLength
      },
      requestId: "start",
      type: "session.start"
    });
    await send(service, {
      payload: {
        chunkBase64: base64,
        index: 0,
        sessionId: "missing-printer",
        totalChunks: 1
      },
      requestId: "chunk",
      type: "file.chunk"
    });
    await send(service, {
      payload: {
        sessionId: "missing-printer"
      },
      requestId: "finish",
      type: "session.finish"
    });

    const response = await send(service, {
      payload: {
        request: {
          fileName: "demo.pdf",
          mode: "normal",
          order: "asc",
          pollIntervalMs: 10,
          printer: "Other",
          timeoutMs: 1000
        },
        sessionId: "missing-printer"
      },
      requestId: "print",
      type: "print.submit"
    });

    expect(response.ok).toBe(false);
    if (!response.ok) {
      expect(response.error.state).toBe("printer-not-found");
    }
  });
});
