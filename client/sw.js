// Service worker: cache Đảo Rubik 3D (gói esbuild + shell + tài nguyên tĩnh tải khi chơi) → mở nhanh, lần 2 offline vẫn vào được.
try { importScripts('/dist/sw-manifest.js'); } catch (e) {}
const CACHE = self.__SW_CACHE || 'dao-rubik-v6';
const PRECACHE = self.__SW_PRECACHE || [
  '/', '/ocean.html', '/offline.html', '/manifest.webmanifest',
  '/icons/logo.svg', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png',
  '/lib/three/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js',
  '/lib/three/examples/jsm/libs/draco/gltf/draco_decoder.wasm',
  '/assets/models/hero-rogue-rig.glb',
  '/assets/tex/ground-detail.webp',
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => Promise.all(PRECACHE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => {
  const d = e.data;
  if (!d || d.type !== 'CACHE_URLS' || !Array.isArray(d.urls)) return;
  e.waitUntil(
    caches.open(CACHE).then(c => Promise.all(d.urls.map(async u => {
      try {
        const hit = await c.match(u, { ignoreSearch: true });
        if (!hit) { const r = await fetch(u); if (r.ok) await c.put(u, r); }
      } catch {}
    })))
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/socket.io/') || url.pathname.startsWith('/api/') || url.pathname.startsWith('/pay/') || url.pathname.startsWith('/school/')) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).then(r => {
        if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); }
        return r;
      }).catch(() =>
        caches.match(e.request, { ignoreSearch: true })
          .then(r => r || caches.match('/'))
          .then(r => r || caches.match('/ocean.html'))
          .then(r => r || caches.match('/offline.html'))
      )
    );
    return;
  }
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      return fetch(e.request).then(r => {
        if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); }
        return r;
      });
    })
  );
});
