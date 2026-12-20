// Service worker: lưu sẵn giao diện và dữ liệu để app mở được cả khi mất mạng.
// Khi sửa các tệp của app, tăng số phiên bản dưới đây để điện thoại tải bản mới.
const VERSION = 'xoso-v1';
const SHELL = [
  './', 'index.html', 'vietlott.html', 'app.css', 'app.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'data/xsmb.json', 'data/vietlott.json'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Ưu tiên mạng; quá 7 giây hoặc mất mạng thì dùng bản đã lưu (đánh dấu x-sw-cache để trang biết).
async function networkFirst(req) {
  const cache = await caches.open(VERSION);
  const net = fetch(req).then(res => {
    if (res.ok) cache.put(req, res.clone());
    return res;
  });
  try {
    return await Promise.race([net, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 7000))]);
  } catch (err) {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (!hit) return net;
    const headers = new Headers(hit.headers);
    headers.set('x-sw-cache', '1');
    return new Response(await hit.blob(), { status: hit.status, statusText: hit.statusText, headers });
  }
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(VERSION);
  const hit = await cache.match(req);
  const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') cache.put(req, res.clone()); return res; }).catch(() => hit);
  return hit || net;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin || url.hostname === 'raw.githubusercontent.com') e.respondWith(networkFirst(req));
  else if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') e.respondWith(staleWhileRevalidate(req));
});
