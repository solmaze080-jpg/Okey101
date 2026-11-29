const SURUM = 'okey-web-v1';
const KABUK = ['./', 'index.html', 'app.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'Poppins-Regular.ttf', 'Poppins-Medium.ttf', 'Poppins-Bold.ttf'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SURUM).then((c) => c.addAll(KABUK)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== SURUM).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const ayniKaynak = u.origin === location.origin;
  const ort = u.hostname === 'cdn.jsdelivr.net' && u.pathname.indexOf('/npm/onnxruntime-web') === 0;
  if (!ayniKaynak && !ort) return;
  const guncelOnce = ayniKaynak && (/\.(html|js|webmanifest)$/.test(u.pathname) || u.pathname.endsWith('/'));
  if (guncelOnce) {
    // Önce önbellekten göster, arkada güncelle
    e.respondWith(caches.open(SURUM).then((c) => c.match(r).then((m) => {
      const ag = fetch(r).then((res) => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => m);
      return m || ag;
    })));
  } else {
    // Model, yazı tipi, ONNX dosyaları: önbellek öncelikli
    e.respondWith(caches.open(SURUM).then((c) => c.match(r).then((m) => m || fetch(r).then((res) => { if (res.ok) c.put(r, res.clone()); return res; }))));
  }
});
