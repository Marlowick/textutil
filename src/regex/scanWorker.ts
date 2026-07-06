import { parentPort } from "worker_threads";
import { scanRegexSync } from "./scanLogic";

parentPort?.on(
  "message",
  (msg: { text: string; pattern: string; flags?: string }) => {
    try {
      const result = scanRegexSync(msg.text, msg.pattern, msg.flags);
      parentPort?.postMessage({ ok: true, result });
    } catch (err) {
      parentPort?.postMessage({
        ok: false,
        error: err instanceof Error ? err.message : String(err)
      });
    }
  }
);
