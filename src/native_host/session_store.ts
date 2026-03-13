import { base64ToBytes } from "../shared/encoding";
import { PrintServiceError } from "../shared/errors";
import { validateUploadSessionMeta } from "../shared/validation";
import type { UploadSessionMeta } from "../shared/types";

interface UploadSessionState extends UploadSessionMeta {
  chunks: Uint8Array[];
  expectedChunks: number | null;
  receivedBytes: number;
  finished: boolean;
  combinedBytes: Uint8Array | null;
}

export class UploadSessionStore {
  private readonly sessions = new Map<string, UploadSessionState>();

  start(meta: UploadSessionMeta): UploadSessionState {
    validateUploadSessionMeta(meta);

    const state: UploadSessionState = {
      ...meta,
      chunks: [],
      combinedBytes: null,
      expectedChunks: null,
      finished: false,
      receivedBytes: 0
    };

    this.sessions.set(meta.sessionId, state);
    return state;
  }

  appendChunk(payload: {
    sessionId: string;
    index: number;
    totalChunks: number;
    chunkBase64: string;
  }): UploadSessionState {
    const session = this.requireSession(payload.sessionId);
    if (session.finished) {
      throw new PrintServiceError("invalid-argument", "Session is already finished");
    }
    if (payload.index < 0 || payload.index >= payload.totalChunks) {
      throw new PrintServiceError("invalid-argument", "Chunk index is out of range");
    }
    if (session.expectedChunks === null) {
      session.expectedChunks = payload.totalChunks;
    } else if (session.expectedChunks !== payload.totalChunks) {
      throw new PrintServiceError("invalid-argument", "totalChunks does not match the current session");
    }
    if (payload.index !== session.chunks.length) {
      throw new PrintServiceError("invalid-argument", "Chunks must arrive in sequential order");
    }

    const bytes = base64ToBytes(payload.chunkBase64);
    session.chunks.push(bytes);
    session.receivedBytes += bytes.byteLength;

    if (session.receivedBytes > session.totalBytes) {
      throw new PrintServiceError("invalid-argument", "Received more bytes than declared");
    }

    return session;
  }

  finish(sessionId: string): UploadSessionState {
    const session = this.requireSession(sessionId);
    if (session.finished) {
      return session;
    }
    if (session.receivedBytes !== session.totalBytes) {
      throw new PrintServiceError(
        "invalid-argument",
        `Expected ${session.totalBytes} bytes but received ${session.receivedBytes}`
      );
    }
    if (session.expectedChunks !== null && session.expectedChunks !== session.chunks.length) {
      throw new PrintServiceError("invalid-argument", "Did not receive all file chunks");
    }

    session.combinedBytes = concatUint8Arrays(session.chunks);
    session.finished = true;
    return session;
  }

  getBytes(sessionId: string): Uint8Array {
    const session = this.requireSession(sessionId);
    if (!session.finished || !session.combinedBytes) {
      throw new PrintServiceError("invalid-argument", "Session is not finished");
    }
    return session.combinedBytes;
  }

  getMeta(sessionId: string): UploadSessionMeta {
    const session = this.requireSession(sessionId);
    return {
      fileName: session.fileName,
      mimeType: session.mimeType,
      sessionId: session.sessionId,
      totalBytes: session.totalBytes
    };
  }

  delete(sessionId: string): boolean {
    return this.sessions.delete(sessionId);
  }

  private requireSession(sessionId: string): UploadSessionState {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new PrintServiceError("invalid-argument", `Unknown sessionId: ${sessionId}`);
    }
    return session;
  }
}

function concatUint8Arrays(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  const target = new Uint8Array(total);

  let offset = 0;
  for (const chunk of chunks) {
    target.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return target;
}
