// SPDX-License-Identifier: Apache-2.0
const CACHE = "ledgink-shell-v6";
self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(["./", "./index.html", "./manifest.webmanifest"])));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("ledgink-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (url.pathname.endsWith("/manifest.webmanifest")) {
    // Localised manifest written by the app wins; the static
    // English manifest is the fallback before first run.
    event.respondWith(
      caches.match("./manifest.webmanifest?localised=1")
        .then((hit) => hit || fetch(event.request))
    );
    return;
  }
  if (event.request.mode === "navigate") {
    // Network-first navigation: stale shell must never blank the app.
    event.respondWith(
      fetch(event.request).then((res) => {
        if (res.ok) caches.open(CACHE).then((c) => c.put("./index.html", res.clone()));
        return res;
      }).catch(() => caches.match("./index.html"))
    );
    return;
  }
  event.respondWith(
    caches.match(event.request).then((hit) => {
      const network = fetch(event.request).then((res) => {
        if (res.ok) caches.open(CACHE).then((c) => c.put(event.request, res.clone()));
        return res;
      }).catch(() => hit);
      return hit || network;
    })
  );
});
