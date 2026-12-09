// Service worker: hands every request under the proxy prefix to the Scramjet controller
// running in the page. Jetstream's own files are always checked for a newer version.
importScripts("./vendor/controller/controller.sw.js");

const PROXY_PATH = new URL("./~/sj/", self.registration.scope).pathname;

self.addEventListener("fetch", (event) => {
	if ($scramjetController.shouldRoute(event)) {
		event.respondWith($scramjetController.route(event));
	} else if (new URL(event.request.url).pathname.startsWith(PROXY_PATH)) {
		event.respondWith(routeWhenConnected(event));
	} else if (isOwnFile(event.request)) {
		event.respondWith(fresh(event.request));
	}
});

// GitHub Pages lets browsers reuse a file for 10 minutes, so after an update the old Settings
// page (or script, or stylesheet) could keep showing. Ask the server whether each of Jetstream's
// own files changed instead: unchanged ones come back as a tiny "304 Not Modified", from the
// browser's cache; changed ones are downloaded straight away.
function isOwnFile(request) {
	if (request.method !== "GET") return false;
	const url = new URL(request.url);
	return url.origin === self.location.origin && url.pathname.startsWith(new URL(self.registration.scope).pathname);
}
async function fresh(request) {
	try {
		// A page load (mode "navigate") can't be copied into a new Request, so fetch its address.
		if (request.mode === "navigate") return await fetch(request.url, { cache: "no-cache", credentials: "same-origin" });
		return await fetch(new Request(request, { cache: "no-cache" }));
	} catch {
		return fetch(request); // offline or the check failed: whatever the browser has
	}
}

// Take over open Jetstream pages as soon as a new version of this worker arrives, so the fix
// above applies straight after an update (the pages reconnect their proxy on "controllerchange").
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

// The browser stops an idle service worker, and the link to the page's proxy is lost with it.
// The request that wakes the worker up again arrives before the page has reconnected, so it used
// to fall through to the website (and its "couldn't be loaded" page). Ask the pages to reconnect
// and hold the request until they have.
async function routeWhenConnected(event) {
	for (const client of await self.clients.matchAll()) client.postMessage({ $controller$swrevive: {} });
	const until = Date.now() + 8000;
	while (Date.now() < until) {
		await new Promise((r) => setTimeout(r, 50));
		if ($scramjetController.shouldRoute(event)) return $scramjetController.route(event);
	}
	return fetch(event.request);
}
