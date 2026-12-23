/* TraumaKine: uso sin internet */
const PRE = 'traumakine-', C = PRE + 'v0.2.0';
const F = ["./", "app.js", "apple-touch-icon.png", "casa.js", "cen.js", "clin.js", "data-af.js", "data-casa.js", "data-com.js", "data-edu.js", "data-ejtk.js", "data-ex.js", "data-pat.js", "data-pict.js", "data-tests.js", "data-tests2.js", "data-tz.js", "fases.js", "icon-192.png", "icon-512.png", "index.html", "manifest.webmanifest", "plan-core.js", "report.js", "tools.js", "lib/inflate.js", "lib/jspdf.umd.min.js", "lib/qrcode.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith(PRE) && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(C).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true }); if (hit) return hit;
    const r = await fetch(e.request, { cache: 'no-cache' }); if (r.ok) c.put(e.request, r.clone()); return r;
  }));
});
