import process from "node:process";

import { PrintServiceError, asPrintServiceError } from "../shared/errors";
import type {
  AnyNativeEnvelope,
  HostHealthPayload,
  JobCleanupPayload,
  NativeJobCleanupPayload,
  NativeJobLookupPayload,
  NativePayloadMap,
  NativePrintSubmitPayload,
  NativeResponseEnvelope,
  NativeResponseMap,
  PrinterListPayload,
  SessionAcceptedPayload
} from "../shared/protocol";
import { NATIVE_HOST_NAME, type PrintSubmissionResult } from "../shared/types";
import { validatePrintRequest, validateUploadSessionMeta } from "../shared/validation";
import { JobStore } from "./job_store";
import { transformPdfForPrint } from "./pdf_pipeline";
import {
  collectNativeHostDiagnostics,
  type PrinterGateway,
  PrintersJsGateway
} from "./printer_gateway";
import { UploadSessionStore } from "./session_store";
import { writeTempPdfFile } from "./temp_files";

function createSuccessEnvelope<TKey extends keyof NativePayloadMap>(
  requestId: string,
  type: TKey,
  payload: NativeResponseMap[TKey]
): NativeResponseEnvelope<NativeResponseMap[TKey]> {
  return {
    ok: true,
    payload,
    requestId,
    type
  };
}

function createErrorEnvelope<TKey extends keyof NativePayloadMap>(
  requestId: string,
  type: TKey,
  error: PrintServiceError
): NativeResponseEnvelope {
  return {
    error: error.toFailure(),
    ok: false,
    payload: error.toFailure(),
    requestId,
    type
  };
}

export class NativeHostService {
  constructor(
    private readonly printerGateway: PrinterGateway = new PrintersJsGateway(),
    private readonly sessions = new UploadSessionStore(),
    private readonly jobs = new JobStore(),
    private readonly now = () => Date.now()
  ) {}

  async handle(
    envelope: AnyNativeEnvelope
  ): Promise<NativeResponseEnvelope> {
    try {
      switch (envelope.type) {
        case "health.check":
          return createSuccessEnvelope(envelope.requestId, envelope.type, this.healthCheck());
        case "printers.list":
          return createSuccessEnvelope(envelope.requestId, envelope.type, await this.listPrinters());
        case "diagnostics.collect":
          return createSuccessEnvelope(
            envelope.requestId,
            envelope.type,
            await collectNativeHostDiagnostics()
          );
        case "session.start":
          return createSuccessEnvelope(
            envelope.requestId,
            envelope.type,
            this.startSession(envelope.payload)
          );
        case "file.chunk":
          return createSuccessEnvelope(
            envelope.requestId,
            envelope.type,
            this.appendChunk(envelope.payload)
          );
        case "session.finish":
          return createSuccessEnvelope(
            envelope.requestId,
            envelope.type,
            this.finishSession(envelope.payload.sessionId)
          );
        case "print.submit":
          return createSuccessEnvelope(
            envelope.requestId,
            envelope.type,
            await this.submitPrint(envelope.payload)
          );
        case "job.status":
          return createSuccessEnvelope(
            envelope.requestId,
            envelope.type,
            this.lookupJob(envelope.payload)
          );
        case "job.cleanup":
          return createSuccessEnvelope(
            envelope.requestId,
            envelope.type,
            await this.cleanupJob(envelope.payload)
          );
        default:
          return assertNever(envelope);
      }
    } catch (error) {
      return createErrorEnvelope(envelope.requestId, envelope.type, asPrintServiceError(error));
    }
  }

  private healthCheck(): HostHealthPayload {
    return {
      connected: true,
      hostName: NATIVE_HOST_NAME,
      hostVersion: "0.1.0",
      platform: process.platform
    };
  }

  private async listPrinters(): Promise<PrinterListPayload> {
    return {
      printers: await this.printerGateway.listPrinters()
    };
  }

  private startSession(payload: NativePayloadMap["session.start"]): SessionAcceptedPayload {
    validateUploadSessionMeta(payload);
    const session = this.sessions.start(payload);
    return {
      acceptedBytes: session.receivedBytes,
      receivedChunks: session.chunks.length,
      sessionId: session.sessionId
    };
  }

  private appendChunk(payload: NativePayloadMap["file.chunk"]): SessionAcceptedPayload {
    const session = this.sessions.appendChunk(payload);
    return {
      acceptedBytes: session.receivedBytes,
      receivedChunks: session.chunks.length,
      sessionId: session.sessionId
    };
  }

  private finishSession(sessionId: string): SessionAcceptedPayload {
    const session = this.sessions.finish(sessionId);
    return {
      acceptedBytes: session.receivedBytes,
      receivedChunks: session.chunks.length,
      sessionId: session.sessionId
    };
  }

  private async submitPrint(payload: NativePrintSubmitPayload): Promise<PrintSubmissionResult> {
    validatePrintRequest(payload.request);
    const hasPrinter = await this.printerGateway.printerExists(payload.request.printer);
    if (!hasPrinter) {
      throw new PrintServiceError(
        "printer-not-found",
        `Printer not found: ${payload.request.printer}`
      );
    }

    const originalBytes = this.sessions.getBytes(payload.sessionId);
    const transformedBytes = await transformPdfForPrint(
      originalBytes,
      payload.request.mode,
      payload.request.order
    );
    const filePath = await writeTempPdfFile(payload.request.fileName, transformedBytes);
    const startedAt = this.now();

    const job = this.jobs.create({
      createdAt: startedAt,
      durationMs: 0,
      fileName: payload.request.fileName,
      filePath,
      mode: payload.request.mode,
      order: payload.request.order,
      printer: payload.request.printer,
      reason: undefined,
      state: "pending"
    });

    queueMicrotask(() => {
      void this.runJob(
        job.jobId,
        payload.request.jobName ?? payload.request.fileName,
        payload.request.timeoutMs
      );
    });
    return this.jobs.get(job.jobId);
  }

  private lookupJob(payload: NativeJobLookupPayload): PrintSubmissionResult {
    return this.jobs.get(payload.jobId);
  }

  private async cleanupJob(payload: NativeJobCleanupPayload): Promise<JobCleanupPayload> {
    const deletedJob =
      typeof payload.jobId === "number" ? await this.jobs.cleanup(payload.jobId) : false;
    const deletedSession =
      typeof payload.sessionId === "string" ? this.sessions.delete(payload.sessionId) : false;

    return {
      deletedJob,
      deletedSession
    };
  }

  private async runJob(jobId: number, jobName: string, timeoutMs: number): Promise<void> {
    const current = this.jobs.get(jobId);
    this.jobs.update(jobId, { state: "processing" });
    const startedAt = this.now();

    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

    try {
      await Promise.race([
        this.printerGateway.printFile({
          filePath: current.filePath,
          jobName,
          printerName: current.printer
        }),
        new Promise<never>((_resolve, reject) => {
          timeoutHandle = setTimeout(() => {
            reject(new PrintServiceError("timeout", "Print job timed out", jobId));
          }, timeoutMs);
        })
      ]);

      this.jobs.update(jobId, {
        durationMs: this.now() - startedAt,
        state: "completed"
      });
    } catch (error) {
      const serviceError = asPrintServiceError(error);
      this.jobs.update(jobId, {
        durationMs: this.now() - startedAt,
        reason: serviceError.message,
        state: serviceError.state
      });
    } finally {
      if (timeoutHandle) {
        clearTimeout(timeoutHandle);
      }
    }
  }
}

function assertNever(value: never): never {
  throw new PrintServiceError("invalid-argument", `Unsupported request: ${String(value)}`);
}
