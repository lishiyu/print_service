import { PrintServiceError, asPrintServiceError } from "../shared/errors";
import type {
  ExtensionRequestMap,
  ExtensionRequestType,
  ExtensionResponseMap,
  ExtensionRuntimeMessage,
  ExtensionRuntimeResponse
} from "../shared/extension_messages";

export async function sendRuntimeMessage<TType extends ExtensionRequestType>(
  type: TType,
  payload: ExtensionRequestMap[TType]
): Promise<ExtensionResponseMap[TType]> {
  return new Promise((resolve, reject) => {
    const message: ExtensionRuntimeMessage<TType> = { payload, type };

    chrome.runtime.sendMessage(
      message,
      (response: ExtensionRuntimeResponse<ExtensionResponseMap[TType]> | undefined) => {
        const lastError = chrome.runtime.lastError;
        if (lastError) {
          reject(asPrintServiceError(new Error(lastError.message)));
          return;
        }

        if (!response) {
          reject(asPrintServiceError(new Error("Background response is missing")));
          return;
        }

        if (!response.ok) {
          reject(
            new PrintServiceError(
              response.error?.state ?? "internal-error",
              response.error?.reason ?? "Unknown error",
              response.error?.jobId ?? null
            )
          );
          return;
        }

        if (response.data === undefined) {
          reject(asPrintServiceError(new Error("Background returned no data")));
          return;
        }

        resolve(response.data);
      }
    );
  });
}
