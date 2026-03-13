import { bytesToBase64 } from "../shared/encoding";
import { asPrintServiceError } from "../shared/errors";
import type {
  AnyExtensionRuntimeMessage,
  ExtensionRuntimeResponse
} from "../shared/extension_messages";
import {
  DEFAULT_POLL_INTERVAL_MS,
  DEFAULT_TIMEOUT_MS,
  isTerminalJobState,
  type DiagnosticLogEntry,
  type StoredPreferences
} from "../shared/types";
import { NativeHostPortClient } from "./native_host_client";
import { loadStoredPreferences, saveStoredPreferences } from "./storage_client";

const CHUNK_SIZE_BYTES = 192 * 1024;
const nativeHost = new NativeHostPortClient();
const backgroundLogs: DiagnosticLogEntry[] = [];

function pushBackgroundLog(
  level: DiagnosticLogEntry["level"],
  message: string,
  details?: string
): void {
  backgroundLogs.unshift({
    details,
    level,
    message,
    source: "background",
    timestamp: new Date().toISOString()
  });

  if (backgroundLogs.length > 100) {
    backgroundLogs.length = 100;
  }
}

chrome.runtime.onMessage.addListener(
  (
    message: AnyExtensionRuntimeMessage,
    _sender,
    sendResponse: (response: ExtensionRuntimeResponse) => void
  ) => {
    pushBackgroundLog("info", `Received runtime message: ${message.type}`);
    void handleRuntimeMessage(message)
      .then((data) => {
        sendResponse({
          data,
          ok: true
        });
      })
      .catch((error) => {
        const serviceError = asPrintServiceError(error);
        pushBackgroundLog(
          "error",
          `Runtime message failed: ${message.type}`,
          `${serviceError.state}: ${serviceError.message}`
        );
        sendResponse({
          error: serviceError.toFailure(),
          ok: false
        });
      });

    return true;
  }
);

async function handleRuntimeMessage(message: AnyExtensionRuntimeMessage) {
  switch (message.type) {
    case "app.bootstrap":
      return bootstrap(message.payload.includePrinters ?? true);
    case "host.check":
      return nativeHost.request("health.check", {});
    case "host.diagnostics":
      return collectDiagnostics();
    case "printers.refresh":
      return nativeHost.request("printers.list", {});
    case "preferences.save":
      return saveStoredPreferences(message.payload);
    case "print.submit":
      return submitPrintJob(message.payload);
    default:
      return assertNever(message);
  }
}

async function bootstrap(includePrinters: boolean) {
  const preferences = await loadStoredPreferences();
  pushBackgroundLog("info", `Bootstrapping options/popup; includePrinters=${String(includePrinters)}`);
  try {
    const hostInfo = await nativeHost.request("health.check", {});
    const printers = includePrinters
      ? (await nativeHost.request("printers.list", {})).printers
      : [];
    pushBackgroundLog("info", `Bootstrap succeeded with ${printers.length} printers`);

    return {
      hostInfo,
      preferences,
      printers
    };
  } catch (error) {
    const serviceError = asPrintServiceError(error);
    pushBackgroundLog(
      "error",
      "Bootstrap failed",
      `${serviceError.state}: ${serviceError.message}`
    );
    return {
      hostError: serviceError.toFailure(),
      preferences,
      printers: []
    };
  }
}

async function collectDiagnostics() {
  pushBackgroundLog("info", "Collecting diagnostics from native host");
  const host = await nativeHost.request("diagnostics.collect", {});
  pushBackgroundLog(
    "info",
    "Diagnostics collected",
    `system=${host.systemPrinters.length}, library=${host.libraryPrinters.length}`
  );
  return {
    backgroundLogs: [...backgroundLogs],
    host
  };
}

async function submitPrintJob(payload: {
  fileBytes: ArrayBuffer;
  request: {
    fileName: string;
    jobName?: string;
    mode: "normal" | "odd" | "even";
    order: "asc" | "desc";
    pollIntervalMs?: number;
    printer: string;
    timeoutMs?: number;
  };
}) {
  const sessionId = crypto.randomUUID();
  const fileBytes = new Uint8Array(payload.fileBytes);
  const timeoutMs = payload.request.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const pollIntervalMs = payload.request.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS;
  const totalChunks = Math.max(1, Math.ceil(fileBytes.byteLength / CHUNK_SIZE_BYTES));

  await nativeHost.request("session.start", {
    fileName: payload.request.fileName,
    mimeType: "application/pdf",
    sessionId,
    totalBytes: fileBytes.byteLength
  });

  let queuedJobId: number | undefined;

  try {
    for (let index = 0; index < totalChunks; index += 1) {
      const start = index * CHUNK_SIZE_BYTES;
      const end = Math.min(fileBytes.byteLength, start + CHUNK_SIZE_BYTES);
      const chunk = fileBytes.subarray(start, end);
      await nativeHost.request("file.chunk", {
        chunkBase64: bytesToBase64(chunk),
        index,
        sessionId,
        totalChunks
      });
    }

    await nativeHost.request("session.finish", { sessionId });
    pushBackgroundLog(
      "info",
      "Upload finished; submitting print job",
      `${payload.request.fileName} -> ${payload.request.printer}`
    );
    const queued = await nativeHost.request("print.submit", {
      request: {
        fileName: payload.request.fileName,
        jobName: payload.request.jobName,
        mode: payload.request.mode,
        order: payload.request.order,
        pollIntervalMs,
        printer: payload.request.printer,
        timeoutMs
      },
      sessionId
    });
    queuedJobId = queued.jobId;

    let latest = queued;
    while (!isTerminalJobState(latest.state)) {
      await delay(pollIntervalMs);
      latest = await nativeHost.request("job.status", {
        jobId: latest.jobId
      });
    }

    await persistPreferencesAfterJob(payload.request.printer, payload.request.mode, payload.request.order, latest);
    pushBackgroundLog(
      "info",
      "Print job completed",
      `jobId=${latest.jobId}, state=${latest.state}, printer=${latest.printer}`
    );
    await nativeHost.request("job.cleanup", {
      jobId: latest.jobId,
      sessionId
    });

    return latest;
  } catch (error) {
    const serviceError = asPrintServiceError(error);
    pushBackgroundLog(
      "error",
      "Print job failed",
      `${serviceError.state}: ${serviceError.message}`
    );
    await persistFailedResult(payload.request, error);
    await nativeHost.request("job.cleanup", {
      jobId: queuedJobId,
      sessionId
    });
    throw error;
  }
}

async function persistPreferencesAfterJob(
  defaultPrinter: string,
  defaultMode: StoredPreferences["defaultMode"],
  defaultOrder: StoredPreferences["defaultOrder"],
  result: StoredPreferences["recentResult"]
) {
  await saveStoredPreferences({
    defaultMode,
    defaultOrder,
    defaultPrinter,
    recentResult: result
  });
}

async function persistFailedResult(
  request: {
    mode: StoredPreferences["defaultMode"];
    order: StoredPreferences["defaultOrder"];
    printer: string;
  },
  error: unknown
) {
  const failure = asPrintServiceError(error).toFailure();
  await saveStoredPreferences({
    defaultMode: request.mode,
    defaultOrder: request.order,
    defaultPrinter: request.printer,
    recentResult: failure
  });
}

function delay(timeoutMs: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, timeoutMs);
  });
}

function assertNever(value: never): never {
  throw new Error(`Unhandled message: ${String(value)}`);
}
