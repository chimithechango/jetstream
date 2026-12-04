// Runs inside proxied pages while a YouTube front-end is set (see createFrame in app.js), and only
// does something on Invidious sites.
//
// A Jetstream look for Invidious: dark theme in your accent colour, a floating liquid-glass search
// bar, chips for the "Switch Proxy" servers, rounded video cards and player.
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
.jet-short-nav { position: fixed; right: 18px; top: 50%; translate: 0 -50%; display: flex; flex-direction: column; align-items: center; gap: 10px; z-index: 50; }
.jet-short-nav button {
	width: 50px; height: 50px; border-radius: 50%; cursor: pointer; font-size: 18px; line-height: 50px; padding: 0;
	background: rgba(20, 26, 38, 0.6); color: #fff; border: 1px solid rgba(255, 255, 255, 0.2);
	backdrop-filter: blur(14px) saturate(150%); -webkit-backdrop-filter: blur(14px) saturate(150%);
	box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35); transition: transform .15s, background-color .15s;
}
.jet-short-nav button:hover:not(:disabled) { transform: scale(1.08); }
.jet-short-nav button:disabled { opacity: 0.35; cursor: default; }
.jet-short-nav .count { color: #dfe6ef; font: 600 12px/1 system-ui, sans-serif; text-align: center; text-shadow: 0 1px 4px rgba(0, 0, 0, 0.6); }
`;

	// ---------- The Jetstream look ----------
	const skin = `
html.jet-skin {
	--j-bg: #0f1218; --j-panel: rgba(255, 255, 255, 0.045); --j-panel-2: rgba(255, 255, 255, 0.08);
	--j-line: rgba(255, 255, 255, 0.09); --j-line-strong: rgba(255, 255, 255, 0.18);
	--j-text: #e8edf4; --j-muted: #9aa5b4; --j-accent: #8cc4ff;
	color-scheme: dark; scroll-padding-top: 90px;
}
html.jet-skin body {
	background: radial-gradient(1200px 600px at 10% -10%, color-mix(in srgb, var(--j-accent) 14%, transparent), transparent 60%),
		radial-gradient(900px 500px at 100% 0%, rgba(179, 136, 255, 0.10), transparent 60%), var(--j-bg) !important;
	background-attachment: fixed !important;
	color: var(--j-text) !important; font-family: system-ui, -apple-system, "Segoe UI", sans-serif !important;
	-webkit-font-smoothing: antialiased;
}
html.jet-skin a { color: var(--j-text); }
html.jet-skin a:hover { color: var(--j-accent); }
html.jet-skin hr { border: 0; border-top: 1px solid var(--j-line); }
html.jet-skin #toggle_theme { display: none; }

/* Floating search bar */
html.jet-skin .navbar {
	position: sticky; top: 10px; z-index: 40; margin: 10px 0 18px !important; padding: 6px 10px !important;
	align-items: center; border-radius: 999px; border: 1px solid var(--j-line-strong);
	background: rgba(16, 20, 28, 0.62); backdrop-filter: blur(18px) saturate(150%); -webkit-backdrop-filter: blur(18px) saturate(150%);
	box-shadow: 0 12px 36px rgba(0, 0, 0, 0.35);
}
html.jet-skin .navbar .index-link {
	display: inline-flex; align-items: center; gap: 8px; padding: 4px 8px !important;
	font-weight: 700; text-transform: none; letter-spacing: -.01em; font-size: 17px; color: var(--j-text) !important;
}
html.jet-skin .navbar .index-link::before {
	content: "▶"; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 9px; font-size: 12px; color: #fff;
	background: linear-gradient(135deg, #ff4e45, #ff8a3d); box-shadow: 0 3px 10px rgba(255, 78, 69, 0.35);
}
html.jet-skin .searchbar .pure-form { display: flex; align-items: center; }
html.jet-skin .searchbar .pure-form fieldset { flex: 1; padding: 0; }
html.jet-skin #searchbox {
	width: 100%; height: 38px; padding: 0 44px 0 18px !important; border-radius: 999px !important; font-size: 15px;
	background: rgba(0, 0, 0, 0.32) !important; color: var(--j-text) !important; border: 1px solid var(--j-line-strong) !important;
	box-shadow: none !important; transition: border-color .15s, box-shadow .15s;
}
html.jet-skin #searchbox:focus { border-color: var(--j-accent) !important; box-shadow: 0 0 0 3px color-mix(in srgb, var(--j-accent) 25%, transparent) !important; outline: none; }
html.jet-skin #searchbutton { margin-left: -42px; width: 36px; height: 36px; border-radius: 50%; background: none; border: 0; color: var(--j-muted); cursor: pointer; }
html.jet-skin #searchbutton:hover { color: var(--j-text); background: rgba(255, 255, 255, 0.08); }
html.jet-skin .user-field { display: flex; align-items: center; justify-content: flex-end; }
html.jet-skin .user-field > div { width: auto !important; }
html.jet-skin .user-field .pure-menu-heading {
	padding: 7px 14px !important; border-radius: 999px; text-transform: none; font-weight: 600; font-size: 14px;
	color: var(--j-text) !important;
}
html.jet-skin .user-field .pure-menu-heading:hover { background: rgba(255, 255, 255, 0.1); }

/* "Switch Proxy" servers as chips, the instance notice as a small card */
html.jet-skin .jet-proxies { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 0 !important; margin: 0 0 14px !important; padding: 0 16px !important; }
html.jet-skin .jet-proxies b { font-size: 12px; font-weight: 600; color: var(--j-muted); text-transform: uppercase; letter-spacing: .06em; margin-right: 4px; }
html.jet-skin .jet-proxies a {
	font-size: 12.5px !important; padding: 4px 11px; border-radius: 999px; text-decoration: none !important;
	background: var(--j-panel); border: 1px solid var(--j-line); color: var(--j-muted) !important; transition: background-color .15s, color .15s, border-color .15s;
}
html.jet-skin .jet-proxies a:hover { background: var(--j-panel-2); color: var(--j-text) !important; }
html.jet-skin .jet-proxies a.jet-current { background: color-mix(in srgb, var(--j-accent) 20%, transparent); border-color: color-mix(in srgb, var(--j-accent) 55%, transparent); color: var(--j-text) !important; font-weight: 600; }
html.jet-skin .jet-notice h3 {
	font-size: 13px !important; font-weight: 500; color: var(--j-muted); margin: 0 0 14px; padding: 10px 14px;
	background: var(--j-panel); border: 1px solid var(--j-line); border-radius: 14px;
}
html.jet-skin .jet-notice h3 span { font-size: inherit !important; }

/* Video cards */
html.jet-skin .pure-g > [class*="pure-u-md-1-"] > .h-box {
	padding: 8px 8px 12px; margin: 4px; border-radius: 18px; transition: background-color .15s, transform .15s;
}
html.jet-skin .pure-g > [class*="pure-u-md-1-"] > .h-box:hover { background: var(--j-panel-2); transform: translateY(-2px); }
html.jet-skin .thumbnail { border-radius: 14px; overflow: hidden; }
html.jet-skin img.thumbnail { border-radius: 14px; display: block; }
html.jet-skin .length, html.jet-skin .top-left-overlay p, html.jet-skin .bottom-right-overlay p {
	border-radius: 7px !important; padding: 2px 7px !important; font-weight: 600; font-size: 12px !important;
	background: rgba(0, 0, 0, 0.72) !important; backdrop-filter: blur(6px);
}
html.jet-skin .video-card-row > a > p, html.jet-skin .video-card-row p[dir="auto"]:not(.channel-name):not(.video-data) {
	font-weight: 600; font-size: 14.5px; line-height: 1.35; margin: 10px 0 4px;
	display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
html.jet-skin .channel-name, html.jet-skin .video-data { color: var(--j-muted) !important; font-size: 13px; margin: 2px 0; }
html.jet-skin .icon-buttons a { color: var(--j-muted) !important; opacity: .7; }
html.jet-skin .icon-buttons a:hover { opacity: 1; color: var(--j-text) !important; }

/* Buttons, inputs, filters */
html.jet-skin .pure-button {
	border-radius: 999px !important; padding: 8px 18px !important; font-weight: 600;
	background: var(--j-panel-2) !important; color: var(--j-text) !important; border: 1px solid var(--j-line-strong) !important;
	box-shadow: none !important; transition: background-color .15s, border-color .15s;
}
html.jet-skin .pure-button:hover { border-color: var(--j-accent) !important; background: rgba(255, 255, 255, 0.12) !important; }
html.jet-skin .pure-button-primary, html.jet-skin .pure-button.pure-button-primary { background: var(--j-accent) !important; color: #0d1117 !important; border-color: var(--j-accent) !important; }
html.jet-skin input:not(#searchbox), html.jet-skin select, html.jet-skin textarea {
	background: rgba(0, 0, 0, 0.3) !important; color: var(--j-text) !important; border: 1px solid var(--j-line-strong) !important; border-radius: 10px !important;
}
html.jet-skin #filters summary { cursor: pointer; display: inline-block; padding: 6px 14px; border-radius: 999px; background: var(--j-panel); border: 1px solid var(--j-line); font-size: 14px; }
html.jet-skin #filters summary:hover { background: var(--j-panel-2); }

/* Watch page */
html.jet-skin #player-container { border-radius: 18px; overflow: hidden; box-shadow: 0 18px 50px rgba(0, 0, 0, 0.45); }
html.jet-skin #player-container video { border-radius: 18px; }
html.jet-skin .pure-u-md-12-24 > h1, html.jet-skin #contents h1 { font-weight: 700; letter-spacing: -.01em; }
html.jet-skin #description-box, html.jet-skin #descriptionWrapper, html.jet-skin #comments .h-box {
	border-radius: 14px;
}
html.jet-skin #description-box { background: var(--j-panel); border: 1px solid var(--j-line); padding: 10px 14px; }
html.jet-skin #watch-on-youtube, html.jet-skin #subscribe { border-radius: 999px !important; }
html.jet-skin footer { color: var(--j-muted); opacity: .8; }
`;

	// Jetstream's own settings (the page is inside Jetstream's frame; the proxy hides its storage).
	const J = (() => {
		try {
			return parent.Jetstream || null;
		} catch {
			return null;
		}
	})();

	function applySkin() {
		const root = document.documentElement;
		root.classList.add("jet-skin");
		const accent = J?.settings?.accent;
		if (accent) root.style.setProperty("--j-accent", accent);
		const style = document.createElement("style");
		style.dataset.jetstream = "invidious-skin";
		style.textContent = skin;
		document.head.appendChild(style);

		// Tag the "Switch Proxy" row and the instance notice so they can be styled.
		for (const box of document.querySelectorAll("#contents > .h-box")) {
			if (box.querySelector('a[href*="switchsabrproxy"]') || /^\s*Switch Proxy/i.test(box.textContent)) {
				box.classList.add("jet-proxies");
				box.removeAttribute("style");
				// The server in use is the one Invidious underlines (in an inline style).
				for (const a of box.querySelectorAll("a")) {
					if (/underline|font-weight:\s*(bold|[6-9]00)/i.test(a.getAttribute("style") || "")) a.classList.add("jet-current");
				}
			} else if (box.querySelector('h3 > span[id^="banner"]')) {
				box.classList.add("jet-notice");
			}
		}

		// Liquid glass on the search bar and the Shorts buttons (lib/liquid-glass.js, Chromium only),
		// following Jetstream's "Liquid glass" setting.
		const LG = window.LiquidGlass;
		if (!LG || J?.settings?.liquidGlass === false) return;
		LG.setEnabled(true);
		const nav = document.querySelector(".navbar");
		if (nav) LG.attach(nav, { bezel: 14, thickness: 40, blur: 2, saturation: 1.5, specular: 0.4, tint: "rgba(14, 18, 26, 0.5)" });
		glassShortsNav = (el) => {
			for (const b of el.querySelectorAll("button")) LG.attach(b, { bezel: 12, thickness: 30, specular: 0.6, tint: "rgba(14, 18, 26, 0.35)" });
		};
	}
	let glassShortsNav = () => {};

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
		glassShortsNav(nav);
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
		applySkin();
		saveShortsList();
		watchPage();
	}
	if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
	else start();
})();
