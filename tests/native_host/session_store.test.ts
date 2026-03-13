import { describe, expect, test } from "vitest";

import { bytesToBase64 } from "../../src/shared/encoding";
import { PrintServiceError } from "../../src/shared/errors";
import { UploadSessionStore } from "../../src/native_host/session_store";

describe("UploadSessionStore", () => {
  test("reassembles sequential chunks", () => {
    const store = new UploadSessionStore();
    const bytes = new TextEncoder().encode("hello pdf");

    store.start({
      fileName: "demo.pdf",
      mimeType: "application/pdf",
      sessionId: "session-1",
      totalBytes: bytes.byteLength
    });

    store.appendChunk({
      chunkBase64: bytesToBase64(bytes.subarray(0, 4)),
      index: 0,
      sessionId: "session-1",
      totalChunks: 2
    });
    store.appendChunk({
      chunkBase64: bytesToBase64(bytes.subarray(4)),
      index: 1,
      sessionId: "session-1",
      totalChunks: 2
    });
    store.finish("session-1");

    expect(new TextDecoder().decode(store.getBytes("session-1"))).toBe("hello pdf");
  });

  test("rejects out-of-order chunks", () => {
    const store = new UploadSessionStore();
    const bytes = new TextEncoder().encode("demo");

    store.start({
      fileName: "demo.pdf",
      mimeType: "application/pdf",
      sessionId: "session-2",
      totalBytes: bytes.byteLength
    });

    expect(() =>
      store.appendChunk({
        chunkBase64: bytesToBase64(bytes),
        index: 1,
        sessionId: "session-2",
        totalChunks: 2
      })
    ).toThrowError(PrintServiceError);
  });
});
