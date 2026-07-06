import * as path from "node:path";
import { Worker } from "worker_threads";
import type { ScanResult } from "./scanLogic";

export type { RegexMatch, ScanResult } from "./scanLogic";

const SCAN_TIMEOUT_MS = 5000;

/**
 * Scan text for regex matches, count occurrences, and return dual-sorted results.
 *
 * The actual matching runs in a worker thread and is interrupted if it takes
 * longer than {@link SCAN_TIMEOUT_MS} to mitigate ReDoS attacks from
 * user-provided patterns.
 */
export function scanRegex(text: string, pattern: string, flags?: string): Promise<ScanResult> {
  return new Promise((resolve, reject) => {
    let settled = false;

    const done = (fn: () => void) => {
      if (!settled) {
        settled = true;
        fn();
      }
    };

    let worker: Worker;
    try {
      worker = new Worker(path.join(__dirname, "scanWorker.js"));
    } catch (err) {
      reject(new Error(`Failed to start regex worker: ${err instanceof Error ? err.message : String(err)}`));
      return;
    }

    const timer = setTimeout(() => {
      void worker.terminate();
      done(() => {
        reject(
          new Error(
            `Regex scan timed out after ${SCAN_TIMEOUT_MS / 1000} seconds`
          )
        );
      });
    }, SCAN_TIMEOUT_MS);

    worker.on("message", (msg: { ok: boolean; result?: ScanResult; error?: string }) => {
      clearTimeout(timer);
      void worker.terminate();
      done(() => {
        if (msg.ok && msg.result) {
          resolve(msg.result);
        } else {
          reject(new Error(msg.error ?? "Regex scan failed"));
        }
      });
    });

    worker.on("error", err => {
      clearTimeout(timer);
      void worker.terminate();
      done(() => reject(err));
    });

    worker.postMessage({ text, pattern, flags });
  });
}
