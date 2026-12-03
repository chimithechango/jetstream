// Service worker: hands every request under the proxy prefix to the Scramjet controller
// running in the page. Everything else (the UI itself) is served normally.
importScripts("./vendor/controller/controller.sw.js");

self.addEventListener("fetch", (event) => {
	if ($scramjetController.shouldRoute(event)) {
		event.respondWith($scramjetController.route(event));
	}
});
