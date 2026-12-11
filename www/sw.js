// sw.js — cache-first offline shell for the PWA build. Nothing here talks to a server:
// every request this app makes is for a file that shipped inside www/, so "offline-first"
// and "offline-only" are the same thing for Penelope.
//
// Bump CACHE_VERSION whenever any cached file changes. That's the entire update mechanism:
// a new version name means a new cache is populated, the old one is dropped on activate,
// and app.js's registerServiceWorker() reloads the page once the new worker takes over.
const CACHE_VERSION = 'penelope-v16';

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './fonts/Fraunces-Variable.woff2',
  './js/pwa.js',
  './js/strings.js',
  './js/storage.js',
  './js/queue-engine.js',
  './js/notifications.js',
  './js/export-import.js',
  './js/markdown.js',
  './js/app.js',
  // Both languages' content are precached, not just whichever one a person starts in —
  // otherwise switching languages while offline (Settings has no "you're offline" guard on
  // the switcher) would fail to fetch the other language's data and leave the app stuck.
  './data/it/all_prompts.json',
  './data/it/light_prompts.json',
  './data/it/research_library.json',
  './data/it/unit_intros.json',
  './data/it/track_notes.json',
  './data/it/track_unit_order.json',
  './data/it/consolidated_safety.md',
  './data/it/glossary.json',
  './data/it/roadmap.md',
  './data/en/all_prompts.json',
  './data/en/light_prompts.json',
  './data/en/research_library.json',
  './data/en/unit_intros.json',
  './data/en/track_notes.json',
  './data/en/track_unit_order.json',
  './data/en/consolidated_safety.md',
  './data/en/glossary.json',
  './data/en/roadmap.md',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png'
];

// SPEC:R45 each file is fetched past the browser's HTTP cache ({ cache: 'reload' }), so a
// new CACHE_VERSION always stores the files as deployed, never a stale HTTP-cached copy.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE_URLS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// Cache-first, falling back to network, falling back to the cached index shell for
// navigations (so a deep reload while offline still opens the app instead of an error
// page). Everything this app needs was precached at install time, so the network path
// is really only ever hit right after a fresh deploy, before the new cache is warm.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, copy));
          return response;
        })
        .catch(() => {
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return Response.error();
        });
    })
  );
});
