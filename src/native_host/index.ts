import process from "node:process";

import type { AnyNativeEnvelope } from "../shared/protocol";
import { NativeHostService } from "./native_host_service";
import { NativeMessagingTransport } from "./native_stdio";

process.on("uncaughtException", (error) => {
  process.stderr.write(
    `[uncaughtException] ${error instanceof Error ? error.stack ?? error.message : String(error)}\n`
  );
});

process.on("unhandledRejection", (reason) => {
  process.stderr.write(
    `[unhandledRejection] ${reason instanceof Error ? reason.stack ?? reason.message : String(reason)}\n`
  );
});

const service = new NativeHostService();
const transport = new NativeMessagingTransport(
  process.stdin,
  process.stdout,
  async (message: AnyNativeEnvelope) => service.handle(message)
);

transport.start();
