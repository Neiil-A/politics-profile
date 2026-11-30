// Politics Profile service worker: pages from the network when online, the last copy when offline.
var CACHE = "politics-v2";
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(["index.html", "congress.html", "states.html", "learn.html", "assets/style.css", "assets/guide.css", "assets/app.js", "assets/ladder.js",
                     "assets/icon-192.png"]);
  }).catch(function () {}));
  self.skipWaiting();
});
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(fetch(e.request).then(function (r) {
    var copy = r.clone();
    if (r.ok) caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
    return r;
  }).catch(function () { return caches.match(e.request); }));
});
