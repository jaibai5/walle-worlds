/* Wall-E Worlds · Service Worker: macht das Spiel offline spielbar (Tablet im Auto, iPhone im Flugmodus).
   tools/build.mjs setzt SW ein: { version, cache, core: [...] }.
   - Seite (index.html): zuerst aus dem Netz (höchstens 3 s), sonst aus dem Speicher. So kommt ein Update sofort an.
   - Alles andere (three.js, Symbole): aus dem Speicher, sonst aus dem Netz und dann gespeichert.
   Der Spielstand liegt in localStorage und wird hier nie angefasst. */
'use strict';
const SW = {"version":"1.0.0","cache":"ww-1.0.0-b6a8e56661","core":["./","index.html","manifest.webmanifest","icons/icon.svg","icons/icon-192.png","icons/icon-512.png","vendor/three-0.187.0/three.module.js","vendor/three-0.187.0/three.core.js"]};
self.addEventListener('install', e => { e.waitUntil(caches.open(SW.cache).then(c => c.addAll(SW.core)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.indexOf('ww-') === 0 && k !== SW.cache).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
function fromNet(req, ms) {
  return new Promise((ok, no) => { const t = setTimeout(() => no(new Error('timeout')), ms); fetch(req).then(r => { clearTimeout(t); ok(r); }, err => { clearTimeout(t); no(err); }); });
}
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fromNet(req, 3000).then(r => { if (r && r.ok) { const copy = r.clone(); caches.open(SW.cache).then(c => c.put('./', copy)); } return r; })
      .catch(() => caches.open(SW.cache).then(c => c.match('./').then(m => m || c.match('index.html'))))
      .then(r => r || new Response('<!DOCTYPE html><meta charset="utf-8"><p style="font:20px sans-serif;padding:30px">Offline und noch nicht gespeichert. Bitte einmal mit Internet öffnen.</p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
    return;
  }
  e.respondWith(caches.open(SW.cache).then(c => c.match(req, { ignoreSearch: true }).then(m => m || fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; }))));
});
