const CACHE_VERSION = 'v1.6.1';

const PRECACHE = [
	'./',
	'./index.html',
	'./style.css',
	'./app.js',
	'./qrcode.min.js',
];

self.addEventListener('install', (event) => {
	event.waitUntil(
		caches.open(CACHE_VERSION).then((cache) => cache.addAll(PRECACHE))
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches.keys()
			.then((keys) => Promise.all(
				keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))
			))
			.then(() => self.clients.claim())
	);
});

/* The update banner in app.js sends SKIP_WAITING when the user taps
   Reload. Without this, a new worker stays WAITING until the last old
   page closes - so a plain reload is still served by the old worker,
   the version never bumps, and the banner comes right back. */
self.addEventListener('message', (event) => {
	if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;

	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;

	// Navigations: fresh page first, cached shell when offline.
	if (request.mode === 'navigate') {
		event.respondWith(
			fetch(request).then((res) => {
				const copy = res.clone();
				caches.open(CACHE_VERSION).then((c) => c.put(request, copy));
				return res;
			}).catch(() => caches.match('./index.html'))
		);
		return;
	}

	// Everything else: cache-first, then network (and cache the result).
	event.respondWith(
		caches.match(request).then((cached) =>
			cached ||
			fetch(request).then((res) => {
				const copy = res.clone();
				caches.open(CACHE_VERSION).then((c) => c.put(request, copy));
				return res;
			})
		)
	);
});
