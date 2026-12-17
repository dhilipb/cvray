// shortcut: in-memory sliding-window limiter, resets on restart and is per-instance; move to Redis/DB if scaled horizontally
export function createRateLimiter(limit: number, windowMs: number) {
  const log = new Map<string, number[]>();
  let lastSweep = Date.now();
  // record=false only checks, so callers can count failures alone (e.g. failed logins)
  return function isRateLimited(key: string, record = true): boolean {
    const now = Date.now();
    // Keys that are never seen again would otherwise live forever (memory-exhaustion vector)
    if (now - lastSweep > windowMs) {
      lastSweep = now;
      for (const [k, times] of log) {
        if (!times.length || now - times[times.length - 1] >= windowMs) log.delete(k);
      }
    }
    const recent = (log.get(key) ?? []).filter((t) => now - t < windowMs);
    const limited = recent.length >= limit;
    if (!limited && record) recent.push(now);
    if (recent.length) log.set(key, recent);
    else log.delete(key);
    return limited;
  };
}

// Best-effort client IP; only trustworthy behind a proxy that overwrites X-Forwarded-For.
export const clientIp = (headers: Headers | Record<string, unknown> | undefined) => {
  const raw =
    headers instanceof Headers
      ? headers.get("x-forwarded-for")
      : (headers?.["x-forwarded-for"] as string | undefined);
  return raw?.split(",")[0]?.trim() || "unknown";
};
