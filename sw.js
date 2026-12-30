const CACHE = 'vo-5f8c6299f0', FILES = ["./","app.js","fonts.css","hand.js","hand.json","icon-180.png","icon-512.png","index.html","ink.js","manifest.webmanifest","sheets.js","speech.js","srs.js","store.js","style.css","fonts/bvp400-latin-ext.woff2","fonts/bvp400-latin.woff2","fonts/bvp400-vietnamese.woff2","fonts/bvp600-latin-ext.woff2","fonts/bvp600-latin.woff2","fonts/bvp600-vietnamese.woff2","fonts/mali-latin-ext.woff2","fonts/mali-latin.woff2","fonts/mali-vietnamese.woff2","fonts/paytone-latin-ext.woff2","fonts/paytone-latin.woff2","fonts/paytone-vietnamese.woff2","content.json"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('vo-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
