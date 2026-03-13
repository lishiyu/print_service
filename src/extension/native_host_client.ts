import { PrintServiceError, asPrintServiceError } from "../shared/errors";
import {
  type AnyNativeResponseEnvelope,
  isNativeErrorEnvelope,
  type NativeEnvelope,
  type NativePayloadMap,
  type NativeRequestType,
  type NativeResponseEnvelope,
  type NativeResponseMap
} from "../shared/protocol";
import { NATIVE_HOST_NAME } from "../shared/types";

type NativeResponsePayload = NativeResponseMap[keyof NativeResponseMap];

interface PendingRequest {
  reject: (reason: unknown) => void;
  resolve: (value: NativeResponsePayload) => void;
}

export class NativeHostPortClient {
  private pending = new Map<string, PendingRequest>();

  private port: chrome.runtime.Port | null = null;

  async request<TType extends NativeRequestType>(
    type: TType,
    payload: NativePayloadMap[TType]
  ): Promise<NativeResponseMap[TType]> {
    const port = this.ensurePort();
    const requestId = crypto.randomUUID();

    return new Promise<NativeResponseMap[TType]>((resolve, reject) => {
      this.pending.set(requestId, {
        reject,
        resolve: (value) => {
          resolve(value as NativeResponseMap[TType]);
        }
      });
      const envelope: NativeEnvelope<NativePayloadMap[TType]> = {
        payload,
        requestId,
        type
      };

      try {
        port.postMessage(envelope);
      } catch (error) {
        this.pending.delete(requestId);
        reject(asPrintServiceError(error));
      }
    });
  }

  disconnect(): void {
    if (this.port) {
      this.port.disconnect();
      this.port = null;
    }
    this.rejectAll(new Error("Native host disconnected"));
  }

  private ensurePort(): chrome.runtime.Port {
    if (this.port) {
      return this.port;
    }

    const port = chrome.runtime.connectNative(NATIVE_HOST_NAME);
    port.onMessage.addListener((message: AnyNativeResponseEnvelope) => {
      this.handleMessage(message);
    });
    port.onDisconnect.addListener(() => {
      const lastError = chrome.runtime.lastError;
      this.rejectAll(new Error(lastError?.message ?? "Native host disconnected"));
      this.port = null;
    });
    this.port = port;
    return port;
  }

  private handleMessage(message: NativeResponseEnvelope): void {
    const pending = this.pending.get(message.requestId);
    if (!pending) {
      return;
    }

    this.pending.delete(message.requestId);
    if (isNativeErrorEnvelope(message)) {
      pending.reject(
        new PrintServiceError(
          message.error.state,
          message.error.reason,
          message.error.jobId
        )
      );
      return;
    }

    pending.resolve(message.payload as NativeResponsePayload);
  }

  private rejectAll(error: unknown): void {
    const serviceError = asPrintServiceError(error);
    for (const [, pending] of this.pending) {
      pending.reject(serviceError);
    }
    this.pending.clear();
  }
}
