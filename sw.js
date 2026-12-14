// Bump the version suffix whenever the cached files change,
// so old caches are dropped on activate.
var CACHE_NAME = 'kakikaki-v2';
// Relative to this service worker's scope, so it works both at
// https://iamthe000.github.io/kakikaki/ and anywhere else.
var urlsToCache = [
    './',
    './index.html',
    './src/script.js',
    './src/style.css',
    './manifest.json',
    './icon192x192.png'
];

self.addEventListener('install', function(event) {
    event.waitUntil(
        caches
            .open(CACHE_NAME)
            .then(function(cache) {
                return cache.addAll(urlsToCache);
            })
            .then(function() {
                return self.skipWaiting();
            })
    );
});

self.addEventListener('activate', function(event) {
    event.waitUntil(
        caches
            .keys()
            .then(function(keys) {
                return Promise.all(
                    keys
                        .filter(function(key) { return key !== CACHE_NAME; })
                        .map(function(key) { return caches.delete(key); })
                );
            })
            .then(function() {
                return self.clients.claim();
            })
    );
});

self.addEventListener('fetch', function(event) {
    if (event.request.method !== 'GET') return;
    event.respondWith(
        caches.match(event.request).then(function(cached) {
            // Serve from cache immediately, refresh it in the background
            // so updates arrive on the next load.
            var network = fetch(event.request)
                .then(function(response) {
                    if (response && response.ok &&
                        new URL(event.request.url).origin === self.location.origin) {
                        var copy = response.clone();
                        caches.open(CACHE_NAME).then(function(cache) {
                            cache.put(event.request, copy);
                        });
                    }
                    return response;
                })
                .catch(function() {
                    // Offline: fall back to the cached page for navigations.
                    if (event.request.mode === 'navigate') {
                        return caches.match('./index.html');
                    }
                    return cached;
                });
            return cached || network;
        })
    );
});
