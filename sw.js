/* Offline support. Raise VERSION every time you upload changed files. */
const VERSION = 'cashfolio-v4.23.1';
const FILES = ['./', 'index.html', 'styles.css', 'config.js', 'firebase-config.js', 'cloud.bundle.js', 'pdf.bundle.js', 'vendor/pdfview.js', 'vendor/pdfview.worker.js', 'privacy.html', 'terms.html', 'get.html', 'delete-account.html', 'db.js', 'app.js', 'lang/en.js', 'region.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/sc-in-96.png', 'icons/sc-out-96.png', 'icons/sc-paste-96.png'];

// fetch fresh copies (not the browser's own cache) when a new version installs
// the language files this phone already uses come along too, so an update never turns the app English offline
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const langs = new Set();
    for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) { const m = /\/(lang\/[a-z-]+\.js)$/.exec(new URL(r.url).pathname); if (m && m[1] !== 'lang/en.js') langs.add(m[1]); }
    await (await caches.open(VERSION)).addAll(FILES.concat([...langs]).map(f => new Request(f, { cache: 'reload' })));
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => {
  if (e.data === 'skip') self.skipWaiting();
  // the app names the language it is using, so that file is kept from the first visit
  else if (e.data && /^[a-z-]{2,7}$/.test(e.data.lang || '')) { const f = 'lang/' + e.data.lang + '.js'; e.waitUntil(caches.open(VERSION).then(async c => { if (!await c.match(f)) await c.add(new Request(f, { cache: 'reload' })); }).catch(() => { })); }
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  // your settings files open from the saved copy at once, so a dead connection never holds the app up;
  // a fresh copy is fetched behind the scenes and used the next time the app opens
  if (/\/(config|firebase-config)\.js$/.test(new URL(r.url).pathname)) {
    const stop = new AbortController(), tm = setTimeout(() => stop.abort(), 15000); // give up quietly on a dead connection
    const fresh = fetch(r, { cache: 'no-store', signal: stop.signal }).then(async res => { if (res.ok) { const cp = res.clone(); await (await caches.open(VERSION)).put(r, cp); } return res; }).finally(() => clearTimeout(tm));
    e.waitUntil(fresh.catch(() => { }));
    e.respondWith(caches.open(VERSION).then(c => c.match(r, { ignoreSearch: true })).then(hit => hit || fresh));
    return;
  }
  e.respondWith(
    caches.open(VERSION).then(c => c.match(r, { ignoreSearch: true })).then(hit => hit || fetch(r).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => r.mode === 'navigate' ? caches.open(VERSION).then(c => c.match('index.html')) : Response.error()))
  );
});
