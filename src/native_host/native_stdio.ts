import type { Readable, Writable } from "node:stream";

import { PrintServiceError } from "../shared/errors";
import type {
  AnyNativeEnvelope,
  AnyNativeResponseEnvelope,
  NativeResponseEnvelope
} from "../shared/protocol";

export class NativeMessagingTransport {
  private buffer = Buffer.alloc(0);

  constructor(
    private readonly input: Readable,
    private readonly output: Writable,
    private readonly handler: (message: AnyNativeEnvelope) => Promise<NativeResponseEnvelope>
  ) {}

  start(): void {
    this.input.on("data", (chunk: Buffer) => {
      this.buffer = Buffer.concat([this.buffer, chunk]);
      void this.processBuffer();
    });
    this.input.resume();
  }

  private async processBuffer(): Promise<void> {
    while (this.buffer.byteLength >= 4) {
      const messageLength = this.buffer.readUInt32LE(0);
      if (this.buffer.byteLength < messageLength + 4) {
        return;
      }

      const rawMessage = this.buffer.subarray(4, 4 + messageLength).toString("utf8");
      this.buffer = this.buffer.subarray(4 + messageLength);

      let parsedMessage: AnyNativeEnvelope;
      try {
        parsedMessage = JSON.parse(rawMessage) as AnyNativeEnvelope;
      } catch {
        const error = new PrintServiceError("invalid-argument", "Message body must be valid JSON");
        this.write({
          error: error.toFailure(),
          ok: false,
          payload: error.toFailure(),
          requestId: "unknown",
          type: "health.check"
        });
        continue;
      }

      const response = (await this.handler(parsedMessage)) as AnyNativeResponseEnvelope;
      this.write(response);
    }
  }

  private write(response: NativeResponseEnvelope): void {
    const body = Buffer.from(JSON.stringify(response), "utf8");
    const header = Buffer.alloc(4);
    header.writeUInt32LE(body.byteLength, 0);
    this.output.write(Buffer.concat([header, body]));
  }
}
