const CACHE = 'atabari-v2';
const SHELL = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.hostname.endsWith('supabase.co')) return;
  const library = /(^|\.)(jsdelivr\.net|googleapis\.com|gstatic\.com)$/.test(u.hostname) || u.hostname === 'tile.openstreetmap.org';
  if (r.mode === 'navigate' || u.origin === location.origin) {
    e.respondWith(fetch(r).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match('index.html'))));
  } else if (library) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); } return res; })));
  }
});

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch { d = {title:'Home Is Atabari', body:e.data ? e.data.text() : ''}; }
  e.waitUntil(self.registration.showNotification(d.title || 'Home Is Atabari', {
    body:d.body || '', icon:'icon-192.png', badge:'icon-192.png', tag:d.tag || undefined, lang:'bn',
    timestamp:d.ts || Date.now(), data:{url:d.url || '#home'}
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL('./' + (e.notification.data?.url || '#home'), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type:'window', includeUncontrolled:true}).then(async list => {
    for (const c of list) {
      if (c.url.startsWith(self.registration.scope)) { try { await c.focus(); if ('navigate' in c) await c.navigate(url); return; } catch {} }
    }
    return self.clients.openWindow(url);
  }));
});
