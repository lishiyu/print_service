import { PassThrough } from "node:stream";

import { describe, expect, test } from "vitest";

import { NativeMessagingTransport } from "../../src/native_host/native_stdio";

function encodeMessage(message: unknown): Buffer {
  const body = Buffer.from(JSON.stringify(message), "utf8");
  const header = Buffer.alloc(4);
  header.writeUInt32LE(body.byteLength, 0);
  return Buffer.concat([header, body]);
}

describe("NativeMessagingTransport", () => {
  test("parses framed messages and writes framed responses", async () => {
    const input = new PassThrough();
    const output = new PassThrough();

    const transport = new NativeMessagingTransport(input, output, async (message) => ({
      ok: true,
      payload: { echoed: message.payload },
      requestId: message.requestId,
      type: message.type
    }));
    transport.start();

    input.write(
      encodeMessage({
        payload: { hello: "world" },
        requestId: "123",
        type: "health.check"
      })
    );

    const chunk = await new Promise<Buffer>((resolve) => {
      output.once("data", (data: Buffer) => {
        resolve(data);
      });
    });

    const length = chunk.readUInt32LE(0);
    const body = JSON.parse(chunk.subarray(4, 4 + length).toString("utf8"));
    expect(body.ok).toBe(true);
    expect(body.payload.echoed).toEqual({ hello: "world" });
  });
});
