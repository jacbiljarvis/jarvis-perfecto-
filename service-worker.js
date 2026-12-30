const C = "jarvis-hud-v16";
const F = [
  "./",
  "index.html",
  "style.css?v=13",
  "panel-maestro-fx.js?v=9",
  "jarvis-agentes.js?v=1",
  "app.js?v=15",
  "reactor.js?v=9",
  "manifest.json",
  "icon-192.png",
  "icon-512.png"
];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(C).then((c) =>
      c.addAll(F.map((u) => new Request(new URL(u, self.location.href), { cache: "reload" })))
    )
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((n) => n !== C).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request, { cache: "no-cache" })
      .then((res) => {
        if (res && res.ok && e.request.url.startsWith(self.location.origin)) {
          const copy = res.clone();
          caches.open(C).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
