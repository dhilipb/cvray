// CVRay service worker. Bump VERSION to drop every old cache on the next activate.
const VERSION = "v2";
const STATIC = `static-${VERSION}`; // build assets, fonts, icons: shared by all users
const PAGES = `pages-${VERSION}`; // page HTML: per user, cleared on sign-in/out
const DATA = `data-${VERSION}`; // /api/profiles + session: per user, cleared on sign-in/out
const MAX_ENTRIES = { [STATIC]: 300, [PAGES]: 50, [DATA]: 100 };
const PRECACHE = ["/offline", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(STATIC)
      .then((c) => c.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      const keep = [STATIC, PAGES, DATA];
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => !keep.includes(k)).map((k) => caches.delete(k)));
      // Start the navigation request while the worker boots instead of after it.
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
      await self.clients.claim();
    })(),
  );
});

// Drop the oldest entries (cache keys keep insertion order) once a cache passes its cap.
async function trim(name) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  const extra = keys.length - MAX_ENTRIES[name];
  if (extra > 0) await Promise.all(keys.slice(0, extra).map((k) => cache.delete(k)));
}

async function put(name, req, res) {
  const cache = await caches.open(name);
  await cache.put(req, res);
  await trim(name);
}

const clearUserCaches = () => Promise.all([caches.delete(PAGES), caches.delete(DATA)]);

// Network first so data is never stale while online; the cache only answers when offline.
async function networkFirst(e, name, fallback) {
  try {
    const res = (await e.preloadResponse) || (await fetch(e.request));
    // Redirected responses (e.g. auth bounce to "/") can't be replayed for a navigation.
    if (res.ok && res.type === "basic" && !res.redirected)
      e.waitUntil(put(name, e.request, res.clone()));
    return res;
  } catch {
    return (
      (await caches.match(e.request, { cacheName: name })) ||
      (fallback && (await caches.match(fallback))) ||
      Response.error()
    );
  }
}

// Hashed build files never change: serve from cache, fetch only on a miss.
// Unhashed assets (fonts, icons, images): serve cached copy, refresh in the background.
async function staticAsset(e, hashed) {
  const cached = await caches.match(e.request, { cacheName: STATIC });
  if (cached && hashed) return cached;
  const network = fetch(e.request).then((res) => {
    if (res.ok) e.waitUntil(put(STATIC, e.request, res.clone()));
    return res;
  });
  if (cached) {
    e.waitUntil(network.catch(() => {}));
    return cached;
  }
  return network;
}

const STATIC_EXT = /\.(?:woff2?|ttf|svg|png|jpe?g|webp|avif|ico)$/;

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);

  if (url.origin === "https://fonts.gstatic.com") {
    // react-pdf template fonts: versioned URLs, safe to keep forever.
    if (req.method === "GET") e.respondWith(staticAsset(e, true));
    return;
  }
  if (url.origin !== location.origin) return;

  // A new session or sign-out must not see the previous user's cached pages or data.
  if (req.method === "POST" && /^\/api\/auth\/(signout|callback\/)/.test(url.pathname)) {
    e.waitUntil(clearUserCaches());
    return;
  }
  if (req.method !== "GET") return;

  if (url.pathname.startsWith("/_next/static/")) return e.respondWith(staticAsset(e, true));
  if (STATIC_EXT.test(url.pathname)) return e.respondWith(staticAsset(e, false));

  // Session too, so the offline UI still shows who is signed in.
  if (url.pathname.startsWith("/api/profiles") || url.pathname === "/api/auth/session")
    return e.respondWith(networkFirst(e, DATA));

  // Full page loads only; client-side RSC fetches fall back to a full load when offline,
  // which then lands here.
  if (req.mode === "navigate") return e.respondWith(networkFirst(e, PAGES, "/offline"));
});
