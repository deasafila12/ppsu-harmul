const CACHE_NAME = "ppsu-harmul-shell-v1";
const APP_ROOT = "/ppsu-harmul/";
const SHELL_FILES = [
  APP_ROOT,
  APP_ROOT + "manifest.json",
  APP_ROOT + "icons/icon-192.png",
  APP_ROOT + "icons/icon-512.png",
  APP_ROOT + "icons/icon-512-maskable.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Do not intercept Firebase, authentication, uploads, or other cross-origin requests.
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // Keep the app HTML network-first so users receive the latest application code.
  if (request.mode === "navigate" && url.pathname.startsWith(APP_ROOT)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(APP_ROOT, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(APP_ROOT);
          return cached || Response.error();
        })
    );
  }
});
