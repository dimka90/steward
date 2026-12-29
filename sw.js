const CACHE = "steward-v28";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./css/app.css",
  "./js/icons.js",
  "./js/store.js",
  "./js/ui.js",
  "./js/timers.js",
  "./js/views/today.js",
  "./js/views/money.js",
  "./js/views/goals.js",
  "./js/views/learn.js",
  "./js/views/more.js",
  "./js/main.js"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  // Strictly cleans ONLY static asset caches — NEVER touches localStorage or IndexedDB user data
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (e) => {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});

// Network-first so updates appear immediately online, with full offline fallback
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, clone));
        }
        return res;
      })
      .catch(() =>
        caches.match(e.request, { ignoreSearch: true }).then((cached) => {
          if (cached) return cached;
          if (e.request.mode === "navigate") return caches.match("./index.html", { ignoreSearch: true });
          return undefined;
        })
      )
  );
});
