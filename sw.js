const CACHE_NAME = 'icnv-portal-v3.9.4';
const CORE_ASSETS = [
    'index.html',
    'remote_portal.html',
    'remote-portal.html',
    'musico.html',
    'manifest.json',
    'logo ICNV Projecao.png',
    'icon-192.png',
    'icon-512.png'
];

const OPTIONAL_ASSETS = [
    'assets/icons/app-icon.png',
    'assets/icons/full-logo.png',
    'assets/fontawesome/css/all.min.css',
    'assets/fonts/outfit/index.css',
    'catalog.json'
];

self.addEventListener('install', (event) => {
    self.skipWaiting();
    event.waitUntil(
        caches.open(CACHE_NAME).then(async (cache) => {
            await Promise.allSettled(CORE_ASSETS.map((asset) => cache.add(asset)));
            await Promise.allSettled(OPTIONAL_ASSETS.map((asset) => cache.add(asset)));
        })
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keyList) => {
            return Promise.all(keyList.map((key) => {
                if (key !== CACHE_NAME) {
                    return caches.delete(key);
                }
            }));
        })
    );
    return self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    const url = new URL(event.request.url);
    if (url.origin !== self.location.origin) return;

    const isNetworkFirst =
        event.request.mode === 'navigate' ||
        url.pathname.endsWith('.html') ||
        url.pathname.endsWith('/') ||
        url.pathname.endsWith('/catalog.json') ||
        url.pathname.endsWith('catalog.json');

    if (isNetworkFirst) {
        event.respondWith(
            fetch(event.request)
                .then((networkResponse) => {
                    if (networkResponse && networkResponse.status === 200) {
                        const copy = networkResponse.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
                    }
                    return networkResponse;
                })
                .catch(() => caches.match(event.request))
        );
        return;
    }

    // Cache-First para assets estáticos e imagens de cifras já abertas
    event.respondWith(
        caches.match(event.request).then((response) => {
            return response || fetch(event.request).then((networkResponse) => {
                if (networkResponse && networkResponse.status === 200) {
                    const copy = networkResponse.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
                }
                return networkResponse;
            });
        })
    );
});
