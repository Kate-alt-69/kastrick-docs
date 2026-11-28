// public/kd-offline-sw.js — Opt-in Service Worker for Kastrick Documentation Offline Mode.
// Activated only when the user enables Offline Mode under Cookies / Features.
// Serves cached Next.js Engine pages, static assets, search indexes, and /share routes offline.

const CACHE_NAME = "kastrick-docs-offline-v1";

self.addEventListener("install", (event) => {
	event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
			)
			.then(() => self.clients.claim()),
	);
});

self.addEventListener("fetch", (event) => {
	const request = event.request;
	if (request.method !== "GET") return;

	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;

	event.respondWith(
		(async () => {
			const cache = await caches.open(CACHE_NAME);
			try {
				const networkResponse = await fetch(request);
				if (networkResponse && networkResponse.ok) {
					cache.put(request, networkResponse.clone()).catch(() => {});
				}
				return networkResponse;
			} catch {
				// 1. Exact cached response match (HTML route, JS/CSS bundle, JSON index, or image).
				const cached = await cache.match(request, { ignoreSearch: true });
				if (cached) return cached;

				// 2. Offline /share/<code> route fallback -> serve cached /share shell so ShareResolver runs offline.
				if (url.pathname.startsWith("/share/")) {
					const shareShell = await cache.match("/share");
					if (shareShell) return shareShell;
				}

				// 3. Clean trailing-slash fallback for static-exported routes.
				const trimmed = url.pathname.replace(/\/+$/, "") || "/";
				const trimmedMatch = await cache.match(trimmed);
				if (trimmedMatch) return trimmedMatch;

				// 4. Final navigation fallback to cached landing page.
				if (request.mode === "navigate") {
					const home = await cache.match("/");
					if (home) return home;
				}

				return new Response("Offline — this resource was not included in your local archive.", {
					status: 503,
					headers: { "Content-Type": "text/plain; charset=utf-8" },
				});
			}
		})(),
	);
});
