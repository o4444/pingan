/* 陪考小家教共用離線備援：先上網拿最新版，沒網路時才用上次存下來的頁面
 * 各站 sw.js：const SITE = 'wem'; importScripts('../tutor/sw-base.js');
 * 快取是整個網域共用的，所以只清自己這一站（SITE- 開頭）的舊快取。 */
const C = SITE + '-v4';
const CORE = ['./', './manifest.webmanifest', './icon-192.png', '../plan.js?v=1', '../tutor/law.js?v=1', '../tutor/stat.js?v=1', '../tutor/work.js?v=1', '../tutor/social.js?v=1', '../tutor/core.js?v=4'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(C).then((c) => Promise.all(CORE.map((u) => c.add(u).catch(() => { }))))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(SITE + '-') && k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return; // Worker、GoatCounter、Google 不攔
  e.respondWith(fetch(r).then((res) => { if (res.ok) { const cp = res.clone(); caches.open(C).then((c) => c.put(r, cp)); } return res; })
    .catch(() => caches.open(C).then((c) => c.match(r, { ignoreSearch: true }).then((m) => m || (r.mode === 'navigate' ? c.match('./') : undefined))).then((m) => m || Response.error())));
});
