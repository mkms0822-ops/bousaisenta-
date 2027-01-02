// 「あなたは生き延びれるか」のオフライン用。中身を更新したら、index.html の ?v= と下の V を同じ値に変える
const V = '20270103', NAME = 'survival-' + V, FONT = 'survival-font';
const JS = ['three.min', 'core', 'models', 'town', 'interiors', 'actors', 'items', 'story', 'sim', 'config', 'songs', 'people', 'society', 'score', 'music', 'ui', 'save', 'main'];
const CORE = ['./', 'css/game.css?v=' + V, ...JS.map(n => `js/${n}.js?v=${V}`), 'manifest.webmanifest', 'i/192.png', 'i/180.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('survival-') && x !== NAME && x !== FONT).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  // 文字の形は、一度読んだものを使い回す
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(FONT).then(async c => (await c.match(r)) || fetch(r).then(x => { if (x.ok || x.type === 'opaque') e.waitUntil(c.put(r, x.clone())); return x; })));
    return;
  }
  if (u.origin !== location.origin || !u.href.startsWith(self.registration.scope) || /\.mp3$/.test(u.pathname)) return;
  // ページ本体は新しいものを優先し、つながらないときだけ保存した版を使う
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r, { cache: 'no-store' }).then(x => { if (x.ok) { const y = x.clone(); e.waitUntil(caches.open(NAME).then(c => c.put('./', y))); } return x; }).catch(async () => (await caches.match('./')) || Response.error()));
    return;
  }
  e.respondWith(caches.open(NAME).then(async c => (await c.match(r)) || fetch(r).then(x => { if (x.status === 200) e.waitUntil(c.put(r, x.clone())); return x; })));
});
