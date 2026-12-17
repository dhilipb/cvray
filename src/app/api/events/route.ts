import fs from "fs";
import type { NextRequest } from "next/server";
import { ensureDataDirs, getJobsDir, getProfilesDir } from "@/lib/store";

/* --------- Route Config --------- */

export const dynamic = "force-dynamic";

const DEBOUNCE_MS = 120;
const PING_INTERVAL_MS = 20_000;

/* --------- Server-Sent Events Live Sync --------- */

export async function GET(req: NextRequest) {
  await ensureDataDirs();

  const encoder = new TextEncoder();
  const watchDirs = [getProfilesDir(), getJobsDir()];

  let cleanup: (() => void) | null = null;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      let debounceTimer: ReturnType<typeof setTimeout> | null = null;
      const watchers: fs.FSWatcher[] = [];

      const safeEnqueue = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          teardown();
        }
      };

      const scheduleChange = () => {
        if (closed) return;
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          debounceTimer = null;
          safeEnqueue("data: change\n\n");
        }, DEBOUNCE_MS);
      };

      const pingTimer = setInterval(() => {
        safeEnqueue(": ping\n\n");
      }, PING_INTERVAL_MS);

      const teardown = () => {
        if (closed) return;
        closed = true;
        if (debounceTimer) {
          clearTimeout(debounceTimer);
          debounceTimer = null;
        }
        clearInterval(pingTimer);
        for (let i = 0; i < watchers.length; i += 1) {
          try {
            watchers[i].close();
          } catch {
            // Watcher already closed
          }
        }
        watchers.length = 0;
        try {
          controller.close();
        } catch {
          // Stream already closed
        }
      };

      cleanup = teardown;
      req.signal.addEventListener("abort", teardown, { once: true });

      for (let i = 0; i < watchDirs.length; i += 1) {
        try {
          const watcher = fs.watch(watchDirs[i], () => {
            scheduleChange();
          });
          watcher.on("error", () => {
            // Ignore transient watcher errors
          });
          watchers.push(watcher);
        } catch (err) {
          console.error(`SSE fs.watch error for ${watchDirs[i]}:`, err);
        }
      }

      safeEnqueue(": connected\n\n");
    },
    cancel() {
      cleanup?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
