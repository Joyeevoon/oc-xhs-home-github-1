/* 离线缓存：页面与脚本优先联网取最新，图片和抠图模型优先用缓存 */
const CACHE = 'oc-xhs-v4';
const CORE = ['./', 'index.html', 'style.css', 'js/p5.min.js', 'js/store.js', 'js/oc-anim.js', 'js/oc-tools.js', 'js/headnet.js', 'js/headrig.js', 'js/goods.js', 'js/effects.js', 'js/studio.js', 'js/app.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url); if (url.origin !== location.origin) return;
  const heavy = /\/(img|vendor)\//.test(url.pathname);
  if (heavy) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return res; })));
  } else {
    e.respondWith(fetch(req).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return res; }).catch(() => caches.match(req).then(h => h || caches.match('index.html'))));
  }
});
