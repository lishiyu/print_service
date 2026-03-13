import type {
  NativeHostDiagnostics,
  PrintFailureResult,
  PrintSubmissionRequest,
  PrintSubmissionResult,
  PrinterInfo,
  UploadSessionMeta
} from "./types";

export type NativeRequestType =
  | "health.check"
  | "printers.list"
  | "diagnostics.collect"
  | "session.start"
  | "file.chunk"
  | "session.finish"
  | "print.submit"
  | "job.status"
  | "job.cleanup";

export interface NativeEnvelope<TPayload = unknown> {
  requestId: string;
  type: NativeRequestType;
  payload: TPayload;
}

export type NativeErrorPayload = PrintFailureResult;

export interface NativeSuccessEnvelope<TPayload = unknown>
  extends NativeEnvelope<TPayload> {
  ok: true;
}

export interface NativeErrorEnvelope extends NativeEnvelope<NativeErrorPayload> {
  ok: false;
  error: NativeErrorPayload;
}

export type NativeResponseEnvelope<TPayload = unknown> =
  | NativeSuccessEnvelope<TPayload>
  | NativeErrorEnvelope;

export interface NativeChunkPayload {
  sessionId: string;
  index: number;
  totalChunks: number;
  chunkBase64: string;
}

export interface NativeSessionFinishPayload {
  sessionId: string;
}

export interface NativePrintSubmitPayload {
  sessionId: string;
  request: PrintSubmissionRequest;
}

export interface NativeJobLookupPayload {
  jobId: number;
}

export interface NativeJobCleanupPayload {
  jobId?: number;
  sessionId?: string;
}

export interface HostHealthPayload {
  connected: true;
  hostName: string;
  hostVersion: string;
  platform: string;
}

export interface PrinterListPayload {
  printers: PrinterInfo[];
}

export interface SessionAcceptedPayload {
  sessionId: string;
  acceptedBytes: number;
  receivedChunks?: number;
}

export interface JobCleanupPayload {
  deletedJob: boolean;
  deletedSession: boolean;
}

export type NativePayloadMap = {
  "health.check": Record<string, never>;
  "printers.list": Record<string, never>;
  "diagnostics.collect": Record<string, never>;
  "session.start": UploadSessionMeta;
  "file.chunk": NativeChunkPayload;
  "session.finish": NativeSessionFinishPayload;
  "print.submit": NativePrintSubmitPayload;
  "job.status": NativeJobLookupPayload;
  "job.cleanup": NativeJobCleanupPayload;
};

export type NativeResponseMap = {
  "health.check": HostHealthPayload;
  "printers.list": PrinterListPayload;
  "diagnostics.collect": NativeHostDiagnostics;
  "session.start": SessionAcceptedPayload;
  "file.chunk": SessionAcceptedPayload;
  "session.finish": SessionAcceptedPayload;
  "print.submit": PrintSubmissionResult;
  "job.status": PrintSubmissionResult;
  "job.cleanup": JobCleanupPayload;
};

export type AnyNativeEnvelope = {
  [TType in NativeRequestType]: {
    payload: NativePayloadMap[TType];
    requestId: string;
    type: TType;
  };
}[NativeRequestType];

export type AnyNativeResponseEnvelope = {
  [TType in NativeRequestType]: NativeResponseEnvelope<NativeResponseMap[TType]> & {
    type: TType;
  };
}[NativeRequestType];

export function isNativeErrorEnvelope(
  envelope: NativeResponseEnvelope
): envelope is NativeErrorEnvelope {
  return envelope.ok === false;
}
