/* Offline support. Raise VERSION every time you upload changed files. */
const VERSION = 'cashfolio-v4.18.0';
const FILES = ['./', 'index.html', 'styles.css', 'config.js', 'firebase-config.js', 'cloud.bundle.js', 'pdf.bundle.js', 'vendor/pdfview.js', 'vendor/pdfview.worker.js', 'privacy.html', 'terms.html', 'get.html', 'delete-account.html', 'db.js', 'app.js', 'lang/en.js', 'region.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/sc-in-96.png', 'icons/sc-out-96.png', 'icons/sc-paste-96.png'];

// fetch fresh copies (not the browser's own cache) when a new version installs
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  // your settings file (version number, links) is checked online first, so changes show at once; the saved copy is used offline
  if (/\/(config|firebase-config)\.js$/.test(new URL(r.url).pathname)) {
    e.respondWith(fetch(r, { cache: 'no-store' }).then(res => { if (res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)); } return res; }).catch(() => caches.match(r, { ignoreSearch: true })));
    return;
  }
  e.respondWith(
    caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => r.mode === 'navigate' ? caches.match('index.html') : Response.error()))
  );
});
