const C="jarvix-perfecto-4";
const F=["./","index.html","style.css","app.js","dia3.js","encendido.js","manifest.json","reactor.jpg","mini.jpg","chat.jpg","imagen.jpg","energia.jpg","icon-192.png","icon-512.png","https://cdnjs.cloudflare.com/ajax/libs/lottie-web/5.12.2/lottie_light.min.js"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F))));
self.addEventListener("fetch",e=>{if(e.request.method==="GET")e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("jarvix-perfecto-")&&n!==C).map(n=>caches.delete(n))))));
