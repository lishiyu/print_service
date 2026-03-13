export const NATIVE_HOST_NAME = "com.print_service.native_host";

export type PrintMode = "normal" | "odd" | "even";
export type PrintOrder = "asc" | "desc";
export type PrintJobState =
  | "pending"
  | "processing"
  | "completed"
  | "canceled"
  | "aborted"
  | "stopped"
  | "timeout"
  | "invalid-argument"
  | "printer-not-found"
  | "submission-failed"
  | "internal-error";

export interface PrintSubmissionRequest {
  printer: string;
  fileName: string;
  jobName?: string;
  mode: PrintMode;
  order: PrintOrder;
  timeoutMs: number;
  pollIntervalMs: number;
}

export interface PrintSubmissionResult {
  jobId: number;
  printer: string;
  state: PrintJobState;
  mode: PrintMode;
  order: PrintOrder;
  durationMs: number;
  reason?: string;
}

export interface PrintFailureResult {
  jobId: number | null;
  state: Exclude<PrintJobState, "completed" | "pending" | "processing">;
  reason: string;
}

export interface PrinterInfo {
  displayName?: string;
  name: string;
  systemName?: string;
  driverName?: string;
  isDefault?: boolean;
  uri?: string;
}

export interface DiagnosticLogEntry {
  timestamp: string;
  level: "info" | "error";
  source: "background" | "native-host";
  message: string;
  details?: string;
}

export interface CommandDiagnostic {
  ok: boolean;
  stdout?: string;
  stderr?: string;
  error?: string;
}

export interface NativeHostDiagnostics {
  platform: string;
  hostName: string;
  hostVersion: string;
  systemPrinters: PrinterInfo[];
  libraryPrinters: PrinterInfo[];
  commands: Record<string, CommandDiagnostic>;
  logs: DiagnosticLogEntry[];
}

export interface ExtensionDiagnostics {
  host: NativeHostDiagnostics;
  backgroundLogs: DiagnosticLogEntry[];
}

export interface UploadSessionMeta {
  sessionId: string;
  fileName: string;
  totalBytes: number;
  mimeType: string;
}

export interface PrintDefaults {
  defaultPrinter: string;
  defaultMode: PrintMode;
  defaultOrder: PrintOrder;
}

export interface StoredPreferences extends PrintDefaults {
  recentResult: PrintSubmissionResult | PrintFailureResult | null;
}

export const DEFAULT_PRINT_MODE: PrintMode = "odd";
export const DEFAULT_PRINT_ORDER: PrintOrder = "asc";
export const DEFAULT_TIMEOUT_MS = 10 * 60 * 1000;
export const DEFAULT_POLL_INTERVAL_MS = 1000;

export const TERMINAL_JOB_STATES = new Set<PrintJobState>([
  "completed",
  "canceled",
  "aborted",
  "stopped",
  "timeout",
  "invalid-argument",
  "printer-not-found",
  "submission-failed",
  "internal-error"
]);

export function isTerminalJobState(state: PrintJobState): boolean {
  return TERMINAL_JOB_STATES.has(state);
}
