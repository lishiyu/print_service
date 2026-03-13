import type { PrintFailureResult, PrintJobState } from "./types";

export class PrintServiceError extends Error {
  readonly state: PrintJobState;
  readonly jobId: number | null;

  constructor(state: PrintJobState, reason: string, jobId: number | null = null) {
    super(reason);
    this.name = "PrintServiceError";
    this.state = state;
    this.jobId = jobId;
  }

  toFailure(): PrintFailureResult {
    return {
      jobId: this.jobId,
      reason: this.message,
      state: this.state as PrintFailureResult["state"]
    };
  }
}

export function asPrintServiceError(error: unknown): PrintServiceError {
  if (error instanceof PrintServiceError) {
    return error;
  }

  if (error instanceof Error) {
    return new PrintServiceError("internal-error", error.message);
  }

  return new PrintServiceError("internal-error", "Unknown error");
}
