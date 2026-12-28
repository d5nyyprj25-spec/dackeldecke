// Lässt die Seite auch ohne Internet starten. Frisches aus dem Netz gewinnt, der Speicher springt bei Ausfall oder nach 3 Sekunden ein.
const APP = 'dackel-1', FILES = ['./', 'fredoka.woff2', 'nunito.woff2', 'icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('dackel-') && k !== APP).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(APP), old = await cache.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) e.waitUntil(cache.put(e.request, r.clone())); return r; });
    if (!old) return net;
    return Promise.race([net.catch(() => old), new Promise(ok => setTimeout(ok, 3000, old))]);
  })());
});
