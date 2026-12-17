import fs from "fs";
import type { NextRequest } from "next/server";
import { ensureDataDirs, getJobsDir, getProfilesDir } from "@/lib/store";

/* --------- Route Config --------- */

export const dynamic = "force-dynamic";

const DEBOUNCE_MS = 120;
const PING_INTERVAL_MS = 20_000;

/* --------- Shared Process-Wide File Watcher Hub --------- */

type Subscriber = () => void;

interface WatcherHub {
  subscribers: Set<Subscriber>;
  watchers: fs.FSWatcher[];
  debounceTimer: ReturnType<typeof setTimeout> | null;
}

const globalForHub = globalThis as typeof globalThis & { __cvraySseHub?: WatcherHub };

function getHub(): WatcherHub {
  if (!globalForHub.__cvraySseHub) {
    globalForHub.__cvraySseHub = {
      subscribers: new Set(),
      watchers: [],
      debounceTimer: null,
    };
  }
  return globalForHub.__cvraySseHub;
}

function broadcastChange(hub: WatcherHub) {
  if (hub.debounceTimer) clearTimeout(hub.debounceTimer);
  hub.debounceTimer = setTimeout(() => {
    hub.debounceTimer = null;
    for (const notify of hub.subscribers) {
      notify();
    }
  }, DEBOUNCE_MS);
}

function startWatchersIfNeeded(hub: WatcherHub) {
  if (hub.watchers.length > 0) return;
  const watchDirs = [getProfilesDir(), getJobsDir()];
  for (let i = 0; i < watchDirs.length; i += 1) {
    const dir = watchDirs[i];
    try {
      const watcher = fs.watch(dir, (_event, filename) => {
        if (typeof filename === "string" && filename.endsWith(".tmp")) return;
        broadcastChange(hub);
      });
      watcher.on("error", () => {
        // Drop broken watcher so next subscriber can re-establish cleanly
        const idx = hub.watchers.indexOf(watcher);
        if (idx >= 0) hub.watchers.splice(idx, 1);
        try {
          watcher.close();
        } catch {
          // Ignore close error
        }
      });
      hub.watchers.push(watcher);
    } catch (err) {
      console.error(`SSE fs.watch error for ${dir}:`, err);
    }
  }
}

function stopWatchersIfIdle(hub: WatcherHub) {
  if (hub.subscribers.size > 0) return;
  if (hub.debounceTimer) {
    clearTimeout(hub.debounceTimer);
    hub.debounceTimer = null;
  }
  for (let i = 0; i < hub.watchers.length; i += 1) {
    try {
      hub.watchers[i].close();
    } catch {
      // Watcher already closed
    }
  }
  hub.watchers.length = 0;
}

/* --------- Server-Sent Events Live Sync --------- */

export async function GET(req: NextRequest) {
  await ensureDataDirs();

  const encoder = new TextEncoder();
  const hub = getHub();
  let cleanup: (() => void) | null = null;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;

      const safeEnqueue = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          teardown();
        }
      };

      const onDataChange: Subscriber = () => {
        safeEnqueue("data: change\n\n");
      };

      const pingTimer = setInterval(() => {
        safeEnqueue(": ping\n\n");
      }, PING_INTERVAL_MS);

      const teardown = () => {
        if (closed) return;
        closed = true;
        clearInterval(pingTimer);
        hub.subscribers.delete(onDataChange);
        stopWatchersIfIdle(hub);
        try {
          controller.close();
        } catch {
          // Stream already closed
        }
      };

      cleanup = teardown;
      if (req.signal.aborted) {
        teardown();
        return;
      }
      req.signal.addEventListener("abort", teardown, { once: true });

      hub.subscribers.add(onDataChange);
      startWatchersIfNeeded(hub);
      safeEnqueue(": connected\n\n");
    },
    cancel() {
      cleanup?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "private, no-cache, no-store, no-transform",
      "Content-Encoding": "none",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
