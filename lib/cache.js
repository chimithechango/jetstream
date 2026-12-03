// Local cache for proxied images, fonts and long-lived scripts/styles.
//
// Pages served through a service worker skip the browser's normal HTTP cache, so without this
// every image would be downloaded again (through the Wisp relay) on every visit. Responses are
// stored by their real URL, before Scramjet rewrites them, so cached scripts and styles are still
// rewritten correctly for whichever tab uses them.
"use strict";

window.JetCache = (() => {
	const NAME = "jetstream-resources-v1";
	const MAX_ENTRIES = 3000;
	const MAX_BYTES = 8 * 1024 * 1024; // don't cache anything bigger than 8 MB
	const HOUR = 3600 * 1000;

	// How long each kind of resource may be reused without asking the site again.
	const POLICY = {
		image: { min: 6 * HOUR, max: 7 * 24 * HOUR, needsHeaders: false },
		font: { min: 24 * HOUR, max: 30 * 24 * HOUR, needsHeaders: false },
		style: { min: 0, max: 7 * 24 * HOUR, needsHeaders: true },
		script: { min: 0, max: 7 * 24 * HOUR, needsHeaders: true },
	};

	let cachePromise = null;
	const open = () => (cachePromise ||= caches.open(NAME));
	let writes = 0;
	const stats = { hits: 0, misses: 0, stored: 0 };

	function maxAge(headers) {
		const cc = (headers.get("cache-control") || "").toLowerCase();
		if (/no-store|private|no-cache/.test(cc)) return -1;
		const m = cc.match(/(?:s-)?max-age=(\d+)/);
		if (m) return +m[1] * 1000;
		if (/immutable/.test(cc)) return 30 * 24 * HOUR;
		const expires = Date.parse(headers.get("expires") || "");
		if (!isNaN(expires)) return expires - Date.now();
		return null; // no information
	}

	function cacheable(dest) {
		return Object.prototype.hasOwnProperty.call(POLICY, dest);
	}

	async function get(url, dest) {
		if (!cacheable(dest)) return null;
		try {
			const res = await (await open()).match(url);
			if (!res) {
				stats.misses++;
				return null;
			}
			if (Date.now() > +res.headers.get("x-jet-expires")) {
				stats.misses++;
				return null;
			}
			stats.hits++;
			return res;
		} catch {
			return null;
		}
	}

	// `response` is the network response before rewriting; it is cloned, not consumed.
	function put(url, dest, method, response) {
		const policy = POLICY[dest];
		if (!policy || method !== "GET" || response.status !== 200) return;
		const len = +response.headers.get("content-length");
		if (len > MAX_BYTES) return;
		let age = maxAge(response.headers);
		if (age === -1) return;
		if (age === null) {
			if (policy.needsHeaders) return; // scripts/styles only when the site says they're cacheable
			age = policy.min;
		}
		if (policy.needsHeaders && age < 10 * 60 * 1000) return;
		age = Math.min(Math.max(age, policy.min), policy.max);

		let copy;
		try {
			copy = response.clone();
		} catch {
			return;
		}
		const headers = new Headers();
		for (const [k, v] of copy.headers) {
			if (!/^(set-cookie|set-cookie2)$/i.test(k)) headers.set(k, v);
		}
		headers.set("x-jet-expires", String(Date.now() + age));
		(async () => {
			try {
				const body = await copy.arrayBuffer();
				if (body.byteLength > MAX_BYTES) return;
				await (await open()).put(url, new Response(body, { status: 200, statusText: "OK", headers }));
				stats.stored++;
				if (++writes % 200 === 0) trim();
			} catch {
				// Quota exceeded or similar: just don't cache.
			}
		})();
	}

	// Keep the cache from growing without limit (oldest entries go first).
	async function trim() {
		const cache = await open();
		const keys = await cache.keys();
		const extra = keys.length - MAX_ENTRIES;
		for (let i = 0; i < extra; i++) await cache.delete(keys[i]);
	}

	async function clear() {
		cachePromise = null;
		await caches.delete(NAME);
	}

	async function info() {
		const keys = await (await open()).keys();
		let usage = null;
		try {
			usage = (await navigator.storage.estimate()).usage;
		} catch {}
		return { entries: keys.length, usage, ...stats };
	}

	trim().catch(() => {});
	return { get, put, clear, info, cacheable };
})();
