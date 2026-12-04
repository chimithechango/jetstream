// Runs inside proxied pages while a YouTube front-end is set (see createFrame in app.js), and only
// does something on Invidious sites.
//
// Shorts support for Invidious, which plays Shorts in its normal wide player:
// * a vertical video gets a tall player that fits the window, and loops like a Short;
// * the Shorts on a channel's "Shorts" tab are remembered in order, so a Short opened from there
//   gets ▲ / ▼ buttons (and the ↑ / ↓ keys) to move to the previous or next one.
"use strict";

(() => {
	if (window.__jetInvidious) return;
	window.__jetInvidious = true;

	// This script isn't rewritten by the proxy, so location is the proxied address
	// (".../~/sj/<id>/<id>/<encoded real url>"). Read the real one back out of it.
	const m = location.href.match(/^(.*\/~\/sj\/[^/]+\/[^/]+\/)([^?#]*)/);
	if (!m) return;
	let real;
	try {
		real = new URL(decodeURIComponent(m[2]));
	} catch {
		return;
	}
	const prefix = m[1];
	// The proxied address of a page on the same Invidious site.
	const proxied = (path) => prefix + encodeURIComponent(new URL(path, real.origin).href);

	const KEY = "jetstream:shorts";
	const loadList = () => {
		try {
			return JSON.parse(sessionStorage.getItem(KEY)) || null;
		} catch {
			return null;
		}
	};

	const css = `
html.jet-short #player-container {
	padding-bottom: 0 !important; height: calc(100vh - 150px) !important; min-height: 360px;
	width: auto !important; max-width: 100%; aspect-ratio: var(--jet-ratio, 9 / 16); margin: 0 auto 12px;
}
html.jet-short #player-container > #sabr-player-container,
html.jet-short #player-container > #player {
	padding-bottom: 0 !important; height: 100% !important; width: 100% !important;
}
.jet-short-nav { position: fixed; right: 18px; top: 50%; translate: 0 -50%; display: flex; flex-direction: column; gap: 10px; z-index: 50; }
.jet-short-nav button {
	width: 48px; height: 48px; border-radius: 50%; border: 0; cursor: pointer; font-size: 20px; line-height: 48px;
	background: rgba(40, 40, 40, 0.85); color: #fff; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
}
.jet-short-nav button:hover { background: rgba(70, 70, 70, 0.95); }
.jet-short-nav button:disabled { opacity: 0.35; cursor: default; }
.jet-short-nav .count { color: #ccc; font: 12px/1 system-ui, sans-serif; text-align: center; }
`;

	function isInvidious() {
		return !!document.querySelector('link[rel="search"][title*="Invidious" i], a.index-link, #player_data') ||
			/ - Invidious$/.test(document.title);
	}

	// The video ID a link points to. The proxy rewrites link addresses in the page, so the
	// address may come back proxied; decode it like our own.
	function linkedVideo(a) {
		let href = a.href || "";
		const p = href.match(/\/~\/sj\/[^/]+\/[^/]+\/([^?#]*)/);
		try {
			if (p) href = decodeURIComponent(p[1]);
			const u = new URL(href, real);
			return u.pathname === "/watch" ? u.searchParams.get("v") : null;
		} catch {
			return null;
		}
	}

	// A channel's Shorts tab: remember its Shorts in order.
	function saveShortsList() {
		if (!/\/shorts\/?$/.test(real.pathname)) return;
		const ids = [];
		for (const a of document.querySelectorAll("a[href]")) {
			const id = linkedVideo(a);
			if (id && /^[\w-]{11}$/.test(id) && !ids.includes(id)) ids.push(id);
		}
		if (!ids.length) return;
		// "Next page" continues the same list instead of starting over.
		const old = loadList();
		const list = old && old.channel === real.pathname && real.searchParams.has("continuation")
			? [...old.ids, ...ids.filter((id) => !old.ids.includes(id))]
			: ids;
		sessionStorage.setItem(KEY, JSON.stringify({ channel: real.pathname, ids: list }));
	}

	function setUpShort(video) {
		const id = real.searchParams.get("v");
		document.documentElement.classList.add("jet-short");
		document.documentElement.style.setProperty("--jet-ratio", `${video.videoWidth} / ${video.videoHeight}`);
		video.loop = true;
		document.getElementById("player-container")?.scrollIntoView({ block: "start" });

		const list = loadList();
		const i = list ? list.ids.indexOf(id) : -1;
		if (i < 0) return;
		const go = (j) => {
			if (j < 0 || j >= list.ids.length) return;
			location.href = proxied(`/watch?v=${list.ids[j]}&local=true`);
		};
		const nav = document.createElement("div");
		nav.className = "jet-short-nav";
		nav.innerHTML =
			`<button type="button" title="Previous Short (↑)" aria-label="Previous Short">▲</button>` +
			`<div class="count">${i + 1} / ${list.ids.length}</div>` +
			`<button type="button" title="Next Short (↓)" aria-label="Next Short">▼</button>`;
		const [up, , down] = nav.children;
		up.disabled = i === 0;
		down.disabled = i === list.ids.length - 1;
		up.onclick = () => go(i - 1);
		down.onclick = () => go(i + 1);
		document.body.appendChild(nav);
		document.addEventListener("keydown", (e) => {
			if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.("input, textarea, select, [contenteditable]")) return;
			if (e.key === "ArrowDown") go(i + 1);
			else if (e.key === "ArrowUp") go(i - 1);
			else return;
			e.preventDefault();
			e.stopPropagation();
		}, true);
	}

	function watchPage() {
		if (real.pathname !== "/watch") return;
		const check = (video) => {
			if (video.videoHeight > video.videoWidth) setUpShort(video);
		};
		// The player builds its <video> after the page loads.
		const found = () => {
			const video = document.querySelector("video");
			if (!video) return false;
			if (video.readyState >= 1) check(video);
			else video.addEventListener("loadedmetadata", () => check(video), { once: true });
			return true;
		};
		if (found()) return;
		const obs = new MutationObserver(() => found() && obs.disconnect());
		obs.observe(document.documentElement, { childList: true, subtree: true });
		setTimeout(() => obs.disconnect(), 30000);
	}

	function start() {
		if (!isInvidious()) return;
		const style = document.createElement("style");
		style.dataset.jetstream = "invidious";
		style.textContent = css;
		document.head.appendChild(style);
		saveShortsList();
		watchPage();
	}
	if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
	else start();
})();
