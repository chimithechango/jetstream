"use strict";

// Folder the site is served from: "/" locally, "/<repo>/" on a GitHub Pages project site.
const BASE = new URL("./", location.href).pathname;

const DEFAULTS = {
	wisp: "", // empty = pick the fastest of WISP_SERVERS
	transport: "libcurl",
	search: "duckduckgo",
	lang: "auto",
	rain: true,
	rainAmount: 40,
	lightning: false,
	showShortcuts: true,
	performance: "auto", // auto | fast | quality
};

// Public Wisp servers. On startup all are tried at once and the first to answer is used,
// so one being slow or down doesn't break the proxy.
const WISP_SERVERS = ["wss://wisp.mercurywork.shop/", "wss://anura.pro/"];

// Chromebooks and other low-end devices get the lighter start page by default.
const LOW_END_DEVICE =
	/\bCrOS\b/.test(navigator.userAgent) ||
	(navigator.hardwareConcurrency || 8) <= 4 ||
	(navigator.deviceMemory || 8) <= 4;
const isLite = () => settings.performance === "fast" || (settings.performance === "auto" && LOW_END_DEVICE);

// Servers each search engine's results page loads from. Connecting to them ahead of time
// (TLS through the Wisp relay costs several round trips) makes the first search much faster.
const ENGINE_HOSTS = {
	duckduckgo: ["duckduckgo.com", "links.duckduckgo.com", "external-content.duckduckgo.com", "improving.duckduckgo.com"],
	google: ["www.google.com", "www.gstatic.com", "ssl.gstatic.com", "encrypted-tbn0.gstatic.com"],
	bing: ["www.bing.com", "th.bing.com", "r.bing.com"],
	brave: ["search.brave.com", "cdn.search.brave.com", "imgs.search.brave.com"],
};

const DEFAULT_SHORTCUTS = [
	{ name: "Google", url: "https://www.google.com" },
	{ name: "YouTube", url: "https://www.youtube.com" },
	{ name: "Wikipedia", url: "https://en.wikipedia.org" },
	{ name: "Reddit", url: "https://www.reddit.com" },
	{ name: "GitHub", url: "https://github.com" },
	{ name: "Discord", url: "https://discord.com/app" },
	{ name: "Spotify", url: "https://open.spotify.com" },
	{ name: "Twitch", url: "https://www.twitch.tv" },
];

// ---------- Languages ----------
// tag: BCP-47 tag sent to sites. ddg: DuckDuckGo region code (kl), where it isn't "<region>-<lang>".
const LANGUAGES = [
	{ tag: "en-US", name: "English (US)" },
	{ tag: "en-GB", name: "English (UK)" },
	{ tag: "es-ES", name: "Español (España)" },
	{ tag: "es-MX", name: "Español (Latinoamérica)" },
	{ tag: "fr-FR", name: "Français" },
	{ tag: "de-DE", name: "Deutsch" },
	{ tag: "it-IT", name: "Italiano" },
	{ tag: "pt-BR", name: "Português (Brasil)" },
	{ tag: "pt-PT", name: "Português (Portugal)" },
	{ tag: "nl-NL", name: "Nederlands" },
	{ tag: "pl-PL", name: "Polski" },
	{ tag: "sv-SE", name: "Svenska" },
	{ tag: "tr-TR", name: "Türkçe" },
	{ tag: "ru-RU", name: "Русский" },
	{ tag: "uk-UA", name: "Українська" },
	{ tag: "ar-SA", name: "العربية", ddg: "xa-ar" },
	{ tag: "hi-IN", name: "हिन्दी", ddg: "in-en" },
	{ tag: "id-ID", name: "Bahasa Indonesia" },
	{ tag: "vi-VN", name: "Tiếng Việt" },
	{ tag: "th-TH", name: "ไทย" },
	{ tag: "ja-JP", name: "日本語", ddg: "jp-jp" },
	{ tag: "ko-KR", name: "한국어", ddg: "kr-kr" },
	{ tag: "zh-CN", name: "中文 (简体)" },
	{ tag: "zh-TW", name: "中文 (繁體)", ddg: "tw-tzh" },
];

// Resolve the chosen language (or "auto" = this browser's language) to the codes each engine wants.
function currentLanguage() {
	let tag = settings.lang;
	if (!tag || tag === "auto") tag = navigator.language || "en-US";
	const known = LANGUAGES.find((l) => l.tag.toLowerCase() === tag.toLowerCase());
	let [lang, region] = tag.split("-");
	lang = lang.toLowerCase();
	region = (region || (lang === "en" ? "US" : lang)).toUpperCase();
	return {
		tag: `${lang}-${region}`,
		lang,
		region,
		ddg: known?.ddg || `${region.toLowerCase()}-${lang}`,
		acceptLanguage: lang === "en" ? `${lang}-${region},en;q=0.9` : `${lang}-${region},${lang};q=0.9,en;q=0.5`,
	};
}

const SEARCH_ENGINES = {
	duckduckgo: (q, l) => `https://duckduckgo.com/?q=${q}&kl=${l.ddg}&kad=${l.lang}_${l.region}`,
	google: (q, l) => `https://www.google.com/search?q=${q}&hl=${l.lang}&gl=${l.region.toLowerCase()}`,
	bing: (q, l) => `https://www.bing.com/search?q=${q}&setlang=${l.lang}&cc=${l.region}&mkt=${l.lang}-${l.region}`,
	brave: (q, l) => `https://search.brave.com/search?q=${q}&country=${l.region.toLowerCase()}&lang=${l.lang}`,
};

const TRANSPORTS = {
	libcurl: {
		src: "vendor/libcurl/index.js",
		make: (wisp) => {
			const T = self.LibcurlTransport;
			const Client = T.LibcurlClient || T.default;
			return new Client({ wisp, websocket: wisp });
		},
	},
	epoxy: {
		src: "vendor/epoxy/index.js",
		make: (wisp) => {
			const T = self.EpoxyTransport;
			const Client = T.EpoxyClient || T.default;
			return new Client({ wisp });
		},
	},
};

const $ = (id) => document.getElementById(id);
const els = {
	progress: $("progress"), setPerf: $("set-perf"),
	home: $("home"), viewport: $("viewport"), status: $("status"), rain: $("rain"), tabs: $("tabs"),
	homeForm: $("home-form"), homeInput: $("home-input"),
	barForm: $("bar-form"), barInput: $("bar-input"),
	scGrid: $("sc-grid"), scSection: document.querySelector(".shortcuts"),
	settings: $("settings"), setWisp: $("set-wisp"), setTransport: $("set-transport"), setSearch: $("set-search"),
	setLang: $("set-lang"), setRain: $("set-rain"), setRainAmount: $("set-rain-amount"), setLightning: $("set-lightning"),
	setShortcuts: $("set-shortcuts"),
};

const ICONS = {
	close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg>',
	globe: '<svg class="fav fav-fallback" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></svg>',
	plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>',
};

// ---------- Storage ----------

function loadJSON(key, fallback) {
	try {
		const v = JSON.parse(localStorage.getItem(key));
		return v ?? fallback;
	} catch {
		return fallback;
	}
}
function loadSettings() {
	const s = { ...DEFAULTS, ...loadJSON("jetstream:settings", {}) };
	// Older versions stored a search URL template instead of an engine name.
	if (!SEARCH_ENGINES[s.search]) {
		s.search = Object.keys(SEARCH_ENGINES).find((k) => String(s.search).includes(k)) || DEFAULTS.search;
	}
	// Older versions saved the old default server; switch those users to automatic selection.
	if (s.wisp === "wss://wisp.mercurywork.shop/") s.wisp = "";
	return s;
}
let settings = loadSettings();
let shortcuts = loadJSON("jetstream:shortcuts", DEFAULT_SHORTCUTS);
const saveSettings = () => localStorage.setItem("jetstream:settings", JSON.stringify(settings));
const saveShortcuts = () => localStorage.setItem("jetstream:shortcuts", JSON.stringify(shortcuts));

function setStatus(msg, isErr = false) {
	els.status.textContent = msg;
	els.status.classList.toggle("err", isErr);
}

function loadScript(src) {
	return new Promise((resolve, reject) => {
		const s = document.createElement("script");
		s.src = src;
		s.onload = resolve;
		s.onerror = () => reject(new Error("Failed to load " + src));
		document.head.appendChild(s);
	});
}

// ---------- Proxy boot ----------

let controller = null;
let iconFrame = null; // a frame that is never shown, used to load favicons through the proxy
let booting = null;

// Resolve after the first server that completes a Wisp handshake (it sends a CONTINUE packet).
function probeWisp(url, timeout = 4000) {
	return new Promise((resolve, reject) => {
		let ws;
		const fail = () => {
			clearTimeout(t);
			try { ws.close(); } catch {}
			reject(new Error("unreachable"));
		};
		const t = setTimeout(fail, timeout);
		try {
			ws = new WebSocket(url);
		} catch {
			return fail();
		}
		ws.onmessage = () => {
			clearTimeout(t);
			ws.close();
			resolve(url);
		};
		ws.onerror = fail;
	});
}

let wispInUse = null;
async function chooseWisp() {
	if (settings.wisp) return settings.wisp;
	try {
		return await Promise.any(WISP_SERVERS.map((u) => probeWisp(u)));
	} catch {
		throw new Error("None of the public Wisp servers answered. Check your connection, or set your own server in Settings.");
	}
}

const transportScripts = {};
async function makeTransport() {
	const t = TRANSPORTS[settings.transport] || TRANSPORTS.libcurl;
	transportScripts[t.src] ||= loadScript(BASE + t.src).catch((e) => {
		delete transportScripts[t.src]; // allow a retry
		throw e;
	});
	const [wisp] = await Promise.all([chooseWisp(), transportScripts[t.src]]);
	wispInUse = wisp;
	const transport = t.make(wisp);
	if (typeof transport.init === "function" && !transport.ready) await transport.init();
	return transport;
}

// Open connections to the search engine's servers before they're needed.
let lastWarm = 0;
function preconnect(force = false) {
	if (!controller || (!force && Date.now() - lastWarm < 45000)) return;	lastWarm = Date.now();
	const hosts = ENGINE_HOSTS[settings.search] || [];
	for (const host of hosts) {
		controller.transport
			.request(new URL(`https://${host}/`), "HEAD", null, [["User-Agent", navigator.userAgent]], undefined)
			.then((r) => r.body?.cancel?.())
			.catch(() => {});
	}
}

// A readable page instead of "Internal Service Worker Error" when a site can't be reached.
function errorPage(error) {
	const msg = String(error?.message || error).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
	return `<!DOCTYPE html><meta charset="utf-8"><title>Couldn't load page</title>
<style>body{font:15px/1.5 system-ui,sans-serif;background:#0f1218;color:#e8edf4;display:grid;place-items:center;min-height:90vh;margin:0}
main{max-width:520px;padding:24px}h1{font-size:22px;margin:0 0 8px}p{color:#9aa5b4}
button{font:inherit;background:#8cc4ff;color:#0d1117;border:0;border-radius:8px;padding:8px 16px;font-weight:600;cursor:pointer}
details{margin-top:18px;color:#9aa5b4;font-size:12px}code{word-break:break-all}</style>
<main><h1>This page didn't load</h1>
<p>The site or the proxy server didn't answer in time. This is usually temporary.</p>
<button onclick="location.reload()">Try again</button>
<details><summary>Details</summary><code>${msg}</code></details></main>`;
}

// Send the chosen language to every site, so results don't follow the Wisp server's location.
function installLanguagePlugin(f) {
	const plugin = new $scramjet.Plugin("jetstream-language");
	plugin.tap(f.hooks.fetch.request, (context, props) => {
		const headers = (props.init.headers || []).filter(([k]) => k.toLowerCase() !== "accept-language");
		headers.push(["Accept-Language", currentLanguage().acceptLanguage]);
		props.init.headers = headers;
	});
}

function installErrorPage(f) {
	const plugin = new $scramjet.Plugin("jetstream-errors");
	plugin.tap(f.hooks.error.request, (context, props) => {
		const dest = context.rawrequest.destination;
		if (dest !== "document" && dest !== "iframe") return;
		props.suppressError = true;
		props.setResponse = {
			body: errorPage(context.error),
			status: 502,
			statusText: "Bad Gateway",
			headers: [["Content-Type", "text/html; charset=utf-8"]],
		};
	});
}

function createFrame(iframe) {
	const f = controller.createFrame(iframe);
	installLanguagePlugin(f);
	installErrorPage(f);
	return f;
}

async function boot() {
	if (!("serviceWorker" in navigator)) {
		throw new Error("Service workers are unavailable. Use HTTPS (GitHub Pages is) and a non-private window.");
	}
	// Register the service worker and connect to the Wisp server at the same time.
	setStatus("Connecting…");
	const [reg, transport] = await Promise.all([
		navigator.serviceWorker.register(BASE + "sw.js", { scope: BASE }).then(() => navigator.serviceWorker.ready),
		makeTransport(),
	]);

	const { Controller } = $scramjetController;
	controller = new Controller({
		serviceworker: reg.active,
		transport,
		config: {
			prefix: BASE + "~/sj/",
			scramjetPath: BASE + "vendor/scramjet/scramjet.js",
			injectPath: BASE + "vendor/controller/controller.inject.js",
			wasmPath: BASE + "vendor/scramjet/scramjet.wasm",
		},
	});
	await controller.wait();
	iconFrame = createFrame();
	setStatus("");
	preconnect(true);
	renderTabs();
	// Shortcut icons are nice-to-have: load them once the browser is idle so they don't
	// compete with a search the user may already be typing.
	(window.requestIdleCallback || ((cb) => setTimeout(cb, 1500)))(renderShortcuts, { timeout: 3000 });
}

function ensureBooted() {
	if (!booting) {
		booting = boot().catch((e) => {
			booting = null;
			console.error(e);
			setStatus("Error: " + e.message, true);
			throw e;
		});
	}
	return booting;
}

// A site's favicon, fetched through the proxy (so it isn't blocked and doesn't leak to a third party).
function proxiedIcon(url) {
	if (!iconFrame) return null;
	try {
		const origin = new URL(url).origin;
		return new URL(iconFrame.prefix + controller.config.codec.encode(origin + "/favicon.ico"), location.href).href;
	} catch {
		return null;
	}
}

// ---------- URL helpers ----------

function toUrl(input) {
	input = input.trim();
	if (!input) return null;
	if (/^[a-z][a-z0-9+.-]*:\/\//i.test(input)) return input;
	// "example.com", "example.com/path", "localhost:8080"
	if (!/\s/.test(input) && /^[^\s]+\.[a-z]{2,}(?::\d+)?(\/.*)?$/i.test(input)) return "https://" + input;
	const engine = SEARCH_ENGINES[settings.search] || SEARCH_ENGINES.duckduckgo;
	return engine(encodeURIComponent(input), currentLanguage());
}

// Scramjet tags navigations with internal "$..." params; hide them from the user.
const stripInternal = (s) =>
	s.replace(/([?&])\$[\w-]+=[^&#]*/g, "$1").replace(/\?&+/, "?").replace(/&{2,}/g, "&").replace(/[?&]+(#|$)/, "$1");

// Read the real URL back out of a tab's proxied iframe.
function realUrl(tab) {
	try {
		const href = tab.iframe.contentWindow.location.href;
		const prefix = new URL(tab.frame.prefix, location.href).href;
		if (!href.startsWith(prefix)) return null;
		return stripInternal(controller.config.codec.decode(stripInternal(href.slice(prefix.length))));
	} catch {
		return null;
	}
}

// ---------- Tabs ----------

let tabs = [];
let activeTab = null;
let nextTabId = 1;

function newTab(input) {
	const iframe = document.createElement("iframe");
	iframe.hidden = true;
	els.viewport.appendChild(iframe);
	const tab = { id: nextTabId++, iframe, frame: null, url: null, title: "New Tab", icon: null, loading: false };
	iframe.addEventListener("load", () => {
		tab.loading = false;
		syncTab(tab);
	});
	tabs.push(tab);
	selectTab(tab);
	if (input) navigate(tab, input);
	else els.homeInput.focus();
	return tab;
}

function closeTab(tab) {
	const i = tabs.indexOf(tab);
	if (i < 0) return;
	tab.iframe.remove();
	tabs.splice(i, 1);
	if (!tabs.length) return newTab();
	if (activeTab === tab) selectTab(tabs[Math.min(i, tabs.length - 1)]);
	else renderTabs();
}

function selectTab(tab) {
	activeTab = tab;
	update();
}

async function navigate(tab, input) {
	const url = toUrl(input);
	if (!url) return;
	try {
		await ensureBooted();
	} catch {
		return;
	}
	if (!tab.frame) tab.frame = createFrame(tab.iframe);
	tab.url = url;
	tab.title = new URL(url).hostname.replace(/^www\./, "");
	tab.icon = proxiedIcon(url);
	tab.loading = true;
	tab.frame.go(url);
	update();
}

function goHome(tab) {
	tab.url = null;
	tab.title = "New Tab";
	tab.icon = null;
	tab.loading = false;
	tab.iframe.src = "about:blank";
	update();
	els.homeInput.value = "";
	els.homeInput.focus();
}

// Pull the title/URL out of a tab's page (also catches pushState navigations).
function syncTab(tab) {
	if (!tab.url || !tab.frame) return;
	const real = realUrl(tab);
	if (real && real !== tab.url) {
		if (new URL(real).origin !== new URL(tab.url).origin) tab.icon = proxiedIcon(real);
		tab.url = real;
	}
	try {
		const t = tab.iframe.contentDocument?.title;
		if (t) tab.title = t;
	} catch {}
	if (tab === activeTab) updateBar();
	renderTabs();
}
setInterval(() => document.hidden || tabs.forEach(syncTab), 1000);

function updateBar() {
	const tab = activeTab;
	if (document.activeElement !== els.barInput) els.barInput.value = tab.url || "";
	document.title = tab.url ? tab.title + " · Jetstream" : "Jetstream";
	els.progress.classList.toggle("on", !!tab.loading);
}

// Show the active tab's page, or the start page if it has none.
function update() {
	const onHome = !activeTab.url;
	for (const t of tabs) t.iframe.hidden = t !== activeTab || !t.url;
	els.home.hidden = !onHome;
	els.rain.classList.toggle("off", !onHome);
	updateBar();
	renderTabs();
	applyRain();
}

function renderTabs() {
	const html = tabs.map((t) => {
		const icon = t.icon ? `<img class="fav" alt="" src="${t.icon}" />` : ICONS.globe;
		const title = t.title.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
		return `<div class="tab${t === activeTab ? " active" : ""}${t.loading ? " loading" : ""}" role="tab" data-id="${t.id}" title="${title}">
			${icon}<span class="title">${title}</span>
			<button class="close" aria-label="Close tab">${ICONS.close}</button>
		</div>`;
	}).join("");
	if (els.tabs.innerHTML !== html) {
		els.tabs.innerHTML = html;
		els.tabs.querySelectorAll("img.fav").forEach((img) =>
			img.addEventListener("error", () => img.replaceWith(Object.assign(document.createElement("span"), { innerHTML: ICONS.globe }).firstChild)),
		);
	}
}

els.tabs.addEventListener("click", (e) => {
	const el = e.target.closest(".tab");
	if (!el) return;
	const tab = tabs.find((t) => t.id === +el.dataset.id);
	if (e.target.closest(".close")) closeTab(tab);
	else selectTab(tab);
});
els.tabs.addEventListener("auxclick", (e) => {
	const el = e.target.closest(".tab");
	if (e.button === 1 && el) closeTab(tabs.find((t) => t.id === +el.dataset.id));
});

// ---------- Toolbar ----------

$("tab-new").addEventListener("click", () => newTab());
$("btn-back").addEventListener("click", () => activeTab.frame?.back());
$("btn-fwd").addEventListener("click", () => activeTab.frame?.forward());
$("btn-reload").addEventListener("click", () => activeTab.url && activeTab.frame?.reload());
$("btn-home").addEventListener("click", () => goHome(activeTab));
$("btn-full").addEventListener("click", () => (activeTab.url ? activeTab.iframe : document.documentElement).requestFullscreen?.());
els.barInput.addEventListener("focus", () => {
	els.barInput.select();
	preconnect();
});
// Warm up connections as soon as the user starts on a search.
els.homeInput.addEventListener("focus", () => preconnect());
els.homeInput.addEventListener("input", () => preconnect());
els.barForm.addEventListener("submit", (e) => {
	e.preventDefault();
	els.barInput.blur();
	navigate(activeTab, els.barInput.value);
});
els.homeForm.addEventListener("submit", (e) => {
	e.preventDefault();
	navigate(activeTab, els.homeInput.value);
});

// Opens the proxy inside an about:blank tab so the real address never shows in history.
$("btn-cloak").addEventListener("click", () => {
	const w = window.open("about:blank", "_blank");
	if (!w) return alert("Pop-up blocked. Allow pop-ups for this site and try again.");
	w.document.title = "New Tab";
	const f = w.document.createElement("iframe");
	f.src = location.href.split("#")[0];
	f.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0";
	w.document.body.style.margin = "0";
	w.document.body.appendChild(f);
});

// ---------- Start page: rain, clock, shortcuts ----------

let rainReady = null;
function applyRain(s = settings) {
	RainBackground.set({ intensity: s.rainAmount / 100, lightning: s.lightning });
	const want = s.rain && !els.home.hidden;
	els.rain.classList.toggle("off", els.home.hidden);
	if (!want) return RainBackground.pause();
	if (!rainReady) {
		// Without WebGL the still background image stays in place.
		rainReady = RainBackground.init(els.rain, BASE, { lowPower: isLite() }).catch((e) => {
			console.warn("Rain background disabled:", e);
			throw e;
		});
	}
	rainReady.then(() => (s.rain && !els.home.hidden ? RainBackground.play() : RainBackground.pause())).catch(() => {});
}

function tickClock() {
	const now = new Date();
	const locale = currentLanguage().tag;
	const h = now.getHours();
	$("greeting").textContent = h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
	$("clock-time").textContent = now.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
	$("clock-date").textContent = now.toLocaleDateString(locale, { weekday: "long", month: "long", day: "numeric" });
}
tickClock();
setInterval(tickClock, 1000);

const AVATAR_COLORS = ["#4f7cff", "#e5484d", "#30a46c", "#f76b15", "#8e4ec6", "#12a594", "#d6409f", "#ffb224"];
function renderShortcuts() {
	els.scSection.hidden = !settings.showShortcuts;
	els.scGrid.innerHTML = "";
	shortcuts.forEach((sc, i) => {
		const b = document.createElement("button");
		b.className = "sc";
		b.title = sc.url;
		const ico = document.createElement("span");
		ico.className = "ico";
		ico.style.background = AVATAR_COLORS[[...sc.name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_COLORS.length];
		ico.textContent = sc.name.trim().charAt(0).toUpperCase();
		const src = proxiedIcon(sc.url);
		if (src) {
			const img = new Image();
			img.alt = "";
			img.onload = () => {
				ico.textContent = "";
				ico.style.background = "transparent";
				ico.appendChild(img);
			};
			img.src = src;
		}
		const name = document.createElement("span");
		name.className = "name";
		name.textContent = sc.name;
		const rm = document.createElement("span");
		rm.className = "remove";
		rm.title = "Remove";
		rm.innerHTML = ICONS.close;
		rm.addEventListener("click", (e) => {
			e.stopPropagation();
			shortcuts.splice(i, 1);
			saveShortcuts();
			renderShortcuts();
		});
		b.append(ico, name, rm);
		b.addEventListener("click", () => {
			if (!els.scSection.classList.contains("editing")) navigate(activeTab, sc.url);
		});
		els.scGrid.appendChild(b);
	});
	if (els.scSection.classList.contains("editing")) {
		const add = document.createElement("button");
		add.className = "sc add";
		add.innerHTML = ICONS.plus + "<span class='name'>Add</span>";
		add.addEventListener("click", () => {
			$("sc-name").value = "";
			$("sc-url").value = "";
			$("sc-dialog").showModal();
		});
		els.scGrid.appendChild(add);
	}
}

$("sc-edit").addEventListener("click", (e) => {
	const editing = els.scSection.classList.toggle("editing");
	e.target.textContent = editing ? "Done" : "Edit";
	renderShortcuts();
});
$("sc-dialog").addEventListener("close", () => {
	if ($("sc-dialog").returnValue !== "add") return;
	const name = $("sc-name").value.trim();
	let url = $("sc-url").value.trim();
	if (!name || !url) return;
	if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(url)) url = "https://" + url;
	shortcuts.push({ name, url });
	saveShortcuts();
	renderShortcuts();
});

// ---------- Settings ----------

const autoName = (() => {
	try {
		return new Intl.DisplayNames([navigator.language], { type: "language" }).of(navigator.language);
	} catch {
		return navigator.language;
	}
})();
els.setLang.append(new Option(`Auto (this browser: ${autoName})`, "auto"));
for (const l of LANGUAGES) els.setLang.append(new Option(l.name, l.tag));

function fillSettingsForm(s) {
	els.setWisp.value = s.wisp;
	els.setTransport.value = s.transport;
	els.setSearch.value = s.search;
	els.setLang.value = s.lang;
	els.setRain.checked = s.rain;
	els.setRainAmount.value = s.rainAmount;
	els.setLightning.checked = s.lightning;
	els.setShortcuts.checked = s.showShortcuts;
	els.setPerf.value = s.performance;
}
function readSettingsForm() {
	return {
		performance: els.setPerf.value,
		wisp: els.setWisp.value.trim(),
		transport: els.setTransport.value,
		search: els.setSearch.value,
		lang: els.setLang.value,
		rain: els.setRain.checked,
		rainAmount: +els.setRainAmount.value,
		lightning: els.setLightning.checked,
		showShortcuts: els.setShortcuts.checked,
	};
}

function openSettings() {
	fillSettingsForm(settings);
	els.settings.showModal();
}
$("btn-settings").addEventListener("click", openSettings);
$("foot-settings").addEventListener("click", openSettings);

// Preview rain changes live while the dialog is open.
for (const el of [els.setRain, els.setRainAmount, els.setLightning]) {
	el.addEventListener("input", () => applyRain(readSettingsForm()));
}
$("set-reset").addEventListener("click", () => fillSettingsForm(DEFAULTS));

els.settings.addEventListener("close", async () => {
	if (els.settings.returnValue !== "save") return applyRain(); // undo any live preview
	const next = readSettingsForm();
	const transportChanged = next.wisp !== settings.wisp || next.transport !== settings.transport;
	const langChanged = next.lang !== settings.lang;
	const searchChanged = next.search !== settings.search;
	settings = next;
	saveSettings();
	applyLiteMode();
	applyRain();
	if (searchChanged) preconnect(true);
	tickClock();
	renderShortcuts();
	if (transportChanged && controller) {
		try {
			controller.setTransport(await makeTransport());
			tabs.forEach((t) => t.url && t.frame?.reload());
		} catch (e) {
			setStatus("Error: " + e.message, true);
		}
	} else if (langChanged && activeTab.url) {
		activeTab.frame?.reload();
	}
});

// Lite mode: lower-resolution rain and no live background blur behind panels (that blur is
// recomputed on every rain frame, which is expensive on Chromebook GPUs).
function applyLiteMode() {
	document.documentElement.classList.toggle("lite", isLite());
	RainBackground.setLowPower(isLite());
}

// ---------- Start ----------

applyLiteMode();
renderShortcuts();
// Deep links: https://you.github.io/repo/#https://example.com
const initial = location.hash.length > 1 ? decodeURIComponent(location.hash.slice(1)) : null;
newTab(initial);
window.addEventListener("hashchange", () => {
	if (location.hash.length > 1) newTab(decodeURIComponent(location.hash.slice(1)));
});
// Warm up in the background so the first navigation is fast.
ensureBooted().catch(() => {});
