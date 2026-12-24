/*
 * Kanjiru's service worker: play offline, and never a stale app.
 *
 * The game's own files go to the network first, every time, so a deploy
 * reaches players on their next visit; a copy of each is kept. Only when
 * the network fails (offline, or the server is down) does the copy answer,
 * so a daily can still be played on a train. The site's .htaccess files
 * make browsers recheck pages, scripts, styles and data on every visit, so
 * "the network" is never a stale HTTP cache either.
 *
 * Never touched: api/ (device transfer codes), review/ (dev only), any
 * .php, and anything that isn't a GET. Those go to the network as if there
 * were no service worker, and are never kept.
 *
 * Fonts: the font files (fonts/*.woff2) have a hash of what's in them in
 * their names, so they never change: they come from the copy when there is
 * one. The stylesheet that names them is network first, like the rest.
 *
 * js/service-worker.js registers this file, and sends the files the first
 * visit loaded before this worker was running, so they're kept too.
 *
 * Changing how this file caches: bump VERSION, and old copies are dropped.
 * Removing it: replace this file with one that calls
 * self.registration.unregister(); browsers check it on every visit.
 */
const VERSION = 2;
const SCOPE = new URL('./', self.location).href;   // this folder: the app
const PREFIX = `kanjiru:${SCOPE}:`;                  // worktrees on one server keep apart
const CACHE = `${PREFIX}v${VERSION}`;
const NEVER = ['api/', 'review/'];
const FONT_FILES = /^fonts\/[\w.-]+\.woff2$/;   // in this folder

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

// How a URL is handled: 'network' first, 'cache' first, or null (left alone).
function strategy(url) {
  if (url.origin !== self.location.origin || /\.php$/i.test(url.pathname)) return null;
  const path = url.href.startsWith(SCOPE) ? url.href.slice(SCOPE.length) : '';
  if (NEVER.some((p) => path.startsWith(p))) return null;
  return FONT_FILES.test(path) ? 'cache' : 'network';
}

async function keep(cache, request, response) {
  if (response.ok && response.type !== 'opaque') await cache.put(request, response);
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    keep(cache, request, response.clone()).catch(() => {});
    return response;
  } catch (error) {
    const copy = await cache.match(request, { ignoreSearch: request.mode === 'navigate' });
    if (copy) return copy;
    throw error;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const copy = await cache.match(request);
  if (copy) return copy;
  const response = await fetch(request);
  keep(cache, request, response.clone()).catch(() => {});
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const how = strategy(new URL(request.url));
  if (how === 'network') event.respondWith(networkFirst(request));
  else if (how === 'cache') event.respondWith(cacheFirst(request));
});

// The page's first visit loaded its files before this worker ran: keep the
// ones it lists that aren't kept yet. { warm: [url, …] }
self.addEventListener('message', (event) => {
  const urls = event.data && Array.isArray(event.data.warm) ? event.data.warm : [];
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(urls.map(async (href) => {
      try {
        const url = new URL(href, SCOPE);
        if (!strategy(url) || await cache.match(url.href)) return;
        await keep(cache, url.href, await fetch(url.href));
      } catch (e) { /* offline again, or not allowed: the next visit keeps it */ }
    }));
  })());
});
