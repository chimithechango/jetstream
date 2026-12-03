// Runs inside every proxied page, right after Scramjet sets itself up and before the site's
// own scripts.
//
// Scramjet deletes some browser APIs that could reveal the real address or let a page slip out
// of the proxy. A few sites assume they exist and crash without them (Brave Search shows
// "500 Internal Error" because `navigation` is missing). This puts back safe stand-ins that
// report the site's own address and send any navigation through the proxy.
"use strict";

(() => {
	if ("navigation" in window) return;

	// The real address of this page, read back out of the proxied one.
	function realHref() {
		const m = location.href.match(/\/~\/sj\/[^/]+\/[^/]+\/([^?#]*)(\?[^#]*)?(#.*)?$/);
		if (!m) return location.href;
		const strip = (s) =>
			s.replace(/([?&])\$[\w-]+=[^&#]*/g, "$1").replace(/\?&+/, "?").replace(/&{2,}/g, "&").replace(/[?&]+(#|$)/, "$1");
		try {
			return strip(decodeURIComponent(m[1]) + strip(m[2] || "") + (m[3] || ""));
		} catch {
			return location.href;
		}
	}

	// Navigate through the proxy: Scramjet rewrites links, so clicking one stays inside it.
	function go(url) {
		const a = document.createElement("a");
		a.href = new URL(url, realHref()).href;
		a.click();
	}

	let key = 0;
	class Entry extends EventTarget {
		constructor() {
			super();
			this.key = this.id = String(++key);
			this.index = 0;
			this.sameDocument = true;
		}
		get url() {
			return realHref();
		}
		getState() {
			return history.state ?? undefined;
		}
	}
	const entry = new Entry();
	const result = () => {
		const done = Promise.resolve(entry);
		return { committed: done, finished: done };
	};

	class Navigation extends EventTarget {
		get currentEntry() {
			return entry;
		}
		get transition() {
			return null;
		}
		get activation() {
			return null;
		}
		get canGoBack() {
			return history.length > 1;
		}
		get canGoForward() {
			return false;
		}
		entries() {
			return [entry];
		}
		updateCurrentEntry() {}
		navigate(url) {
			go(url);
			return result();
		}
		reload() {
			location.reload();
			return result();
		}
		back() {
			history.back();
			return result();
		}
		forward() {
			history.forward();
			return result();
		}
		traverseTo() {
			return result();
		}
	}

	Object.defineProperty(window, "navigation", {
		value: new Navigation(),
		configurable: true,
		enumerable: true,
		writable: false,
	});
})();
