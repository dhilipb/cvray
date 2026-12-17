// Bump VERSION to drop old caches. Hashed /_next/static files never change, so cache-first is safe.
const VERSION = "v1";
const STATIC = `static-${VERSION}`;
const PAGES = `pages-${VERSION}`;
const MAX_STATIC = 200;

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(PAGES)
      .then((c) => c.add("/offline"))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => ![STATIC, PAGES].includes(k)).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

async function trim(cache) {
  const keys = await cache.keys();
  await Promise.all(
    keys.slice(0, Math.max(0, keys.length - MAX_STATIC)).map((k) => cache.delete(k)),
  );
}

const isStatic = (url) =>
  url.pathname.startsWith("/_next/static/") ||
  /\.(?:woff2?|svg|png|jpe?g|webp|avif|ico)$/.test(url.pathname);

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.startsWith("/api/")) return;

  if (isStatic(url)) {
    // stale-while-revalidate for unhashed assets, cache-first for hashed ones
    e.respondWith(
      caches.open(STATIC).then(async (cache) => {
        const hit = await cache.match(req);
        const hashed = url.pathname.startsWith("/_next/static/");
        if (hit && hashed) return hit;
        const net = fetch(req).then((res) => {
          if (res.ok) cache.put(req, res.clone()).then(() => trim(cache));
          return res;
        });
        return hit || net;
      }),
    );
    return;
  }

  // Pages are per-user, so never cache their HTML; only show the offline page on failure.
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => caches.match("/offline", { cacheName: PAGES })));
  }
});
