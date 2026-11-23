// Elite Jobs Rwanda — service worker (makes the site installable and usable offline).
// Pages: network first (always the latest jobs), cached copy if offline.
// Files (styles, scripts, fonts, images): cache first, refreshed by each new build.
const V = 'ej-__VERSION__';
const PRECACHE = __PRECACHE__;
// Cloudflare drops ".html" from addresses (a redirect); browsers refuse redirected copies
// when offline, so a clean copy is stored instead.
const clean = r => r.redirected ? r.blob().then(b => new Response(b, { status: 200, headers: r.headers })) : r;
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => Promise.all(PRECACHE.map(u => fetch(u, { cache: 'reload', credentials: 'omit' }).then(clean).then(r => r.ok && c.put(u, r)).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin && u.pathname.startsWith('/api/')) return; // live data: always from the network
  if (u.origin === location.origin && (r.mode === 'navigate' || r.headers.get('accept')?.includes('text/html'))) {
    e.respondWith(fetch(r).then(res => { if (res.ok && !res.redirected) { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); } return res; })
      .catch(() => caches.match(r).then(m => m || caches.match(r, { ignoreSearch: true })).then(m => m || (u.pathname === '/' || u.pathname === '/rw/' || u.pathname === '/fr/' ? caches.match(u.pathname) : null)).then(m => m || caches.match('/offline')).then(m => m || caches.match('/offline.html'))));   // the app opened offline: its saved page, else the offline screen
    return;
  }
  if (u.origin === location.origin || u.hostname === 'images.unsplash.com') {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); } return res; })));
  }
});
