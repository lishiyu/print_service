import type {
  HostHealthPayload,
  PrinterListPayload
} from "./protocol";
import type {
  ExtensionDiagnostics,
  PrintFailureResult,
  PrintSubmissionRequest,
  PrintSubmissionResult,
  StoredPreferences
} from "./types";

export type ExtensionRequestType =
  | "app.bootstrap"
  | "host.check"
  | "host.diagnostics"
  | "printers.refresh"
  | "preferences.save"
  | "print.submit";

export interface SubmitPrintJobPayload {
  fileBytes: ArrayBuffer;
  request: PrintSubmissionRequest;
}

export interface AppBootstrapPayload {
  includePrinters?: boolean;
}

export interface AppBootstrapResponse {
  hostError?: PrintFailureResult;
  hostInfo?: HostHealthPayload;
  preferences: StoredPreferences;
  printers: PrinterListPayload["printers"];
}

export interface ExtensionRequestMap {
  "app.bootstrap": AppBootstrapPayload;
  "host.check": Record<string, never>;
  "host.diagnostics": Record<string, never>;
  "printers.refresh": Record<string, never>;
  "preferences.save": Partial<StoredPreferences>;
  "print.submit": SubmitPrintJobPayload;
}

export interface ExtensionResponseMap {
  "app.bootstrap": AppBootstrapResponse;
  "host.check": HostHealthPayload;
  "host.diagnostics": ExtensionDiagnostics;
  "printers.refresh": PrinterListPayload;
  "preferences.save": StoredPreferences;
  "print.submit": PrintSubmissionResult;
}

export type ExtensionRuntimeMessage<
  TType extends ExtensionRequestType = ExtensionRequestType
> = {
  payload: ExtensionRequestMap[TType];
  type: TType;
};

export type AnyExtensionRuntimeMessage = {
  [TType in ExtensionRequestType]: ExtensionRuntimeMessage<TType>;
}[ExtensionRequestType];

export interface ExtensionRuntimeResponse<TPayload = unknown> {
  data?: TPayload;
  error?: PrintFailureResult;
  ok: boolean;
}
