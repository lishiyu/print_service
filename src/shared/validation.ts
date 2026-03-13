import { PrintServiceError } from "./errors";
import type {
  PrintMode,
  PrintOrder,
  PrintSubmissionRequest,
  UploadSessionMeta
} from "./types";

const VALID_MODES: PrintMode[] = ["normal", "odd", "even"];
const VALID_ORDERS: PrintOrder[] = ["asc", "desc"];

export function validateUploadSessionMeta(meta: UploadSessionMeta): void {
  if (!meta.sessionId.trim()) {
    throw new PrintServiceError("invalid-argument", "sessionId is required");
  }
  if (!meta.fileName.trim()) {
    throw new PrintServiceError("invalid-argument", "fileName is required");
  }
  if (meta.totalBytes <= 0) {
    throw new PrintServiceError("invalid-argument", "totalBytes must be greater than 0");
  }
  if (!meta.mimeType.trim()) {
    throw new PrintServiceError("invalid-argument", "mimeType is required");
  }
}

export function validatePrintRequest(request: PrintSubmissionRequest): void {
  if (!request.printer.trim()) {
    throw new PrintServiceError("invalid-argument", "printer is required");
  }
  if (!request.fileName.trim()) {
    throw new PrintServiceError("invalid-argument", "fileName is required");
  }
  if (!VALID_MODES.includes(request.mode)) {
    throw new PrintServiceError("invalid-argument", "mode must be one of: normal, odd, even");
  }
  if (!VALID_ORDERS.includes(request.order)) {
    throw new PrintServiceError("invalid-argument", "order must be one of: asc, desc");
  }
  if (request.timeoutMs <= 0) {
    throw new PrintServiceError("invalid-argument", "timeoutMs must be greater than 0");
  }
  if (request.pollIntervalMs <= 0) {
    throw new PrintServiceError("invalid-argument", "pollIntervalMs must be greater than 0");
  }
  if (!request.fileName.toLowerCase().endsWith(".pdf")) {
    throw new PrintServiceError("invalid-argument", "fileName must end with .pdf");
  }
}
