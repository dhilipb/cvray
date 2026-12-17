// CVRay service worker. Bump VERSION to drop every old cache on the next activate.
const VERSION = "v3";
const PRECACHE_NAME = `precache-${VERSION}`; // untrimmed critical offline fallback assets
const STATIC = `static-${VERSION}`; // build assets, fonts, icons
const PAGES = `pages-${VERSION}`; // page HTML
const MAX_ENTRIES = { [STATIC]: 300, [PAGES]: 50 };
const PRECACHE = ["/offline", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(PRECACHE_NAME)
      .then((c) => c.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      const keep = [PRECACHE_NAME, STATIC, PAGES];
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => !keep.includes(k)).map((k) => caches.delete(k)));
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
      await self.clients.claim();
    })(),
  );
});

// Drop the oldest entries (cache keys keep insertion order) once a cache passes its cap.
async function trim(name) {
  const cap = MAX_ENTRIES[name];
  if (!cap) return;
  const cache = await caches.open(name);
  const keys = await cache.keys();
  const extra = keys.length - cap;
  if (extra > 0) await Promise.all(keys.slice(0, extra).map((k) => cache.delete(k)));
}

async function put(name, req, res) {
  try {
    const cache = await caches.open(name);
    await cache.put(req, res);
    await trim(name);
  } catch {
    // Ignore storage quota / opaque response cache errors
  }
}

// Network first so HTML is never stale while online; cache only answers when offline.
async function networkFirst(e, name, fallback) {
  try {
    const res = (await e.preloadResponse) || (await fetch(e.request));
    const cc = res.headers.get("cache-control") || "";
    if (res.ok && res.type === "basic" && !res.redirected && !cc.includes("no-store")) {
      e.waitUntil(put(name, e.request, res.clone()));
    }
    return res;
  } catch {
    return (
      (await caches.match(e.request, { cacheName: name })) ||
      (fallback && (await caches.match(fallback, { cacheName: PRECACHE_NAME }))) ||
      Response.error()
    );
  }
}

// Hashed build files never change: serve from cache, fetch only on a miss.
// Unhashed assets (fonts, icons, images): serve cached copy, refresh in the background.
async function staticAsset(e, hashed) {
  const precached = await caches.match(e.request, { cacheName: PRECACHE_NAME });
  if (precached) return precached;
  const cached = await caches.match(e.request, { cacheName: STATIC });
  if (cached && hashed) return cached;
  const network = fetch(e.request)
    .then((res) => {
      if (res.ok) e.waitUntil(put(STATIC, e.request, res.clone()));
      return res;
    })
    .catch(() => cached || Response.error());
  if (cached) {
    e.waitUntil(network);
    return cached;
  }
  return network;
}

const STATIC_EXT = /\.(?:woff2?|ttf|svg|png|jpe?g|webp|avif|ico)$/i;

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);

  if (url.origin === "https://fonts.gstatic.com") {
    // react-pdf template fonts: versioned URLs, safe to keep forever.
    if (req.method === "GET") e.respondWith(staticAsset(e, true));
    return;
  }
  if (url.origin !== location.origin) return;
  if (req.method !== "GET") return;

  // Never cache local-first API responses or SSE streams in the Service Worker.
  if (url.pathname.startsWith("/api/")) return;

  if (url.pathname.startsWith("/_next/static/")) return e.respondWith(staticAsset(e, true));
  if (req.mode !== "navigate" && STATIC_EXT.test(url.pathname)) {
    return e.respondWith(staticAsset(e, false));
  }

  // Full page loads only; client-side RSC fetches fall back to a full load when offline.
  if (req.mode === "navigate") return e.respondWith(networkFirst(e, PAGES, "/offline"));
});
