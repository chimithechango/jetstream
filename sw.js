// Service worker: hands every request under the proxy prefix to the Scramjet controller
// running in the page. Everything else (the UI itself) is served normally.
importScripts("./vendor/controller/controller.sw.js");

const PROXY_PATH = new URL("./~/sj/", self.registration.scope).pathname;

self.addEventListener("fetch", (event) => {
	if ($scramjetController.shouldRoute(event)) {
		event.respondWith($scramjetController.route(event));
	} else if (new URL(event.request.url).pathname.startsWith(PROXY_PATH)) {
		event.respondWith(routeWhenConnected(event));
	}
});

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
