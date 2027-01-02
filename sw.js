const CACHE_NAME = "pointmap-pwa-v3";
const PRECACHE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];
const OFFLINE_CDN_ALLOW = [
  "unpkg.com/leaflet@1.9.4",
  "cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174",
  "cdn.jsdelivr.net/npm/xlsx@0.18.5",
  "cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const reqUrl = event.request.url;
  const isSameOrigin = new URL(reqUrl).origin === self.location.origin;
  const isAllowedCdn = OFFLINE_CDN_ALLOW.some((p) => reqUrl.includes(p));
  if (!isSameOrigin && !isAllowedCdn) return;

  if (isAllowedCdn) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match("./index.html")))
  );
});