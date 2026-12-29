const C = "jarvix-perfecto-6";
const F = ["./", "index.html", "style.css", "app.js", "dia3.js", "reactor.js", "encendido.js", "manifest.json", "reactor.jpg", "mini.jpg", "chat.jpg", "imagen.jpg", "energia.jpg", "icon-192.png", "icon-512.png", "https://cdnjs.cloudflare.com/ajax/libs/lottie-web/5.12.2/lottie_light.min.js"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(C).then((c) => c.addAll(F)));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((n) => n.startsWith("jarvix-perfecto-") && n !== C).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// Network-first para ver cambios al instante; si no hay red, usa caché offline
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request)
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
