const CACHE_NAME = 'nearme-v2';

const APP_ASSETS = [
    '/offline/',
    '/static/css/property-layout.css',
    '/static/js/map.js',
    '/static/js/properties.js',
    '/static/js/property-layout.js',
    '/static/js/pwa.js',
    '/static/pwa/manifest.json',
    '/static/pwa/icons/icon-192.png',
    '/static/pwa/icons/icon-512.png',
    '/static/js/neighbourhood.js',
];


// Cache essential application assets
self.addEventListener('install', event => {

    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(APP_ASSETS))
            .then(() => self.skipWaiting())
    );

});


// Remove outdated NearMe caches
self.addEventListener('activate', event => {

    event.waitUntil(
        caches.keys().then(keys => {

            return Promise.all(
                keys
                    .filter(key =>
                        key.startsWith('nearme-') &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))
            );

        }).then(() => self.clients.claim())
    );

});


// Handle network requests
self.addEventListener('fetch', event => {

    const request = event.request;
    const url = new URL(request.url);

    // Ignore non-GET and external requests
    if (
        request.method !== 'GET' ||
        url.origin !== self.location.origin
    ) {
        return;
    }

    // Navigation requests
    if (request.mode === 'navigate') {

        event.respondWith(
            fetch(request).catch(() =>
                caches.match('/offline/')
            )
        );

        return;
    }

    // Cache approved static assets only
    if (
        APP_ASSETS.includes(url.pathname) &&
        url.pathname.startsWith('/static/')
    ) {

        event.respondWith(

            fetch(request)
                .then(response => {

                    if (response.ok) {

                        const copy = response.clone();

                        caches.open(CACHE_NAME)
                            .then(cache =>
                                cache.put(request, copy)
                            );
                    }

                    return response;
                })
                .catch(() => caches.match(request))

        );

    }

});