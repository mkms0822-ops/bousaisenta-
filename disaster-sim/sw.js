// 中身を更新したら files.json の cache の名前(版)と、下の VERSION を必ず同じ値に変える
const VERSION = 'dsim-1.0.0';
const CORE = ['./', 'index.html', 'main.js', 'engine.js', 'scenarios.js', 'audio.js', 'three.module.min.js', 'manifest.webmanifest', 'files.json', 'privacy.html', 'h/hero.webp', 'i/192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('dsim-') && x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(VERSION).then(async c => { const m = await c.match(e.request, { ignoreSearch: true }); if (m) return m; const r = await fetch(e.request); if (r.ok && r.status === 200) e.waitUntil(c.put(e.request, r.clone())); return r; }));
});
