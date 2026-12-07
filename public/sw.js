// Minimal app-shell service worker (registered in production only, see components/SWRegister.tsx).
// - Navigations: network first, fall back to the cached page (or the cached home shell) offline.
// - Static assets (/_next/static, icons, avatar, fonts): cache first (they are content-hashed).
// - /api/* and cross-origin requests (e.g. WebLLM model shards) are never touched.
const VERSION = "brightor-shell-v4";
const SHELL = ["/", "/chats", "/chat", "/live", "/practice", "/privacy", "/manifest.webmanifest", "/icons/icon.svg", "/icons/icon-192.png", "/avatar/vigya.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((c) => Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => {}))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          if (res.ok) caches.open(VERSION).then((c) => c.put(url.pathname, copy));
          return res;
        })
        .catch(async () => (await caches.match(url.pathname)) || (await caches.match("/")) || Response.error()),
    );
    return;
  }

  if (/^\/(_next\/static|icons|avatar|fonts)\//.test(url.pathname) || url.pathname.startsWith("/_next/static/media/")) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(VERSION).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
  }
});
