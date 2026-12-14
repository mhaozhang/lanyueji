/* 迷你游戏合集 PWA service worker —— 玩过的游戏离线也能开。
 * 本脚本位于 /games/，scope='./' 即 /games/ 全站。
 * 策略：
 *   · 导航页（index.html）：网络优先，离线回退缓存（目录更新及时）
 *   · 游戏页 *.html：缓存优先，玩过就存、离线可开
 *   · 图标 / manifest / 文档：缓存优先
 * 版本号变更即清掉全部旧缓存；改内容时请同时改 VERSION。 */
const VERSION = 'mini-games-pwa-v1';
const CACHE = VERSION;
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/maskable-192.png',
  './assets/maskable-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(CORE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 只管本站 /games/ 下的请求，外链（GitHub 等）放行
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith('/games/')) return;

  // 导航（入口页）：网络优先，离线回退缓存
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  // 其余（游戏页 / 图标 / manifest / 文档）：缓存优先，未命中取网络并写入
  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
    )
  );
});
