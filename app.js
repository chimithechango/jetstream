"use strict";

// Folder the site is served from: "/" locally, "/<repo>/" on a GitHub Pages project site.
const BASE = new URL("./", location.href).pathname;

const DEFAULTS = {
	wisp: "wss://wisp.mercurywork.shop/",
	transport: "libcurl",
	search: "https://duckduckgo.com/?q=%s",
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
	home: $("home"), bar: $("bar"), frame: $("frame"), status: $("status"),
	homeForm: $("home-form"), homeInput: $("home-input"),
	barForm: $("bar-form"), barInput: $("bar-input"),
	settings: $("settings"), setWisp: $("set-wisp"), setTransport: $("set-transport"), setSearch: $("set-search"),
};

function loadSettings() {
	try {
		return { ...DEFAULTS, ...JSON.parse(localStorage.getItem("jetstream:settings") || "{}") };
	} catch {
		return { ...DEFAULTS };
	}
}
function saveSettings(s) {
	localStorage.setItem("jetstream:settings", JSON.stringify(s));
}
let settings = loadSettings();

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
let frame = null;
let booting = null;

async function makeTransport() {
	const t = TRANSPORTS[settings.transport] || TRANSPORTS.libcurl;
	await loadScript(BASE + t.src);
	const transport = t.make(settings.wisp);
	if (typeof transport.init === "function" && !transport.ready) await transport.init();
	return transport;
}

async function boot() {
	if (!("serviceWorker" in navigator)) {
		throw new Error("Service workers are unavailable. Use HTTPS (GitHub Pages is) and a non-private window.");
	}
	setStatus("Starting service worker…");
	await navigator.serviceWorker.register(BASE + "sw.js", { scope: BASE });
	const reg = await navigator.serviceWorker.ready;
	const sw = reg.active;

	setStatus("Connecting to Wisp server…");
	const transport = await makeTransport();

	const { Controller } = $scramjetController;
	controller = new Controller({
		serviceworker: sw,
		transport,
		config: {
			prefix: BASE + "~/sj/",
			scramjetPath: BASE + "vendor/scramjet/scramjet.js",
			injectPath: BASE + "vendor/controller/controller.inject.js",
			wasmPath: BASE + "vendor/scramjet/scramjet.wasm",
		},
	});
	await controller.wait();
	frame = controller.createFrame(els.frame);
	setStatus("");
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

// ---------- Navigation ----------

function toUrl(input) {
	input = input.trim();
	if (!input) return null;
	if (/^[a-z][a-z0-9+.-]*:\/\//i.test(input)) return input;
	// "example.com", "example.com/path", "localhost:8080"
	if (!/\s/.test(input) && /^[^\s]+\.[a-z]{2,}(?::\d+)?(\/.*)?$/i.test(input)) return "https://" + input;
	return settings.search.replace("%s", encodeURIComponent(input));
}

async function go(input) {
	const url = toUrl(input);
	if (!url) return;
	try {
		await ensureBooted();
	} catch {
		return;
	}
	els.home.hidden = true;
	els.bar.hidden = false;
	els.frame.hidden = false;
	els.barInput.value = url;
	frame.go(url);
}

// Read the real URL back out of the proxied iframe so the address bar stays in sync.
function currentRealUrl() {
	try {
		const href = els.frame.contentWindow.location.href;
		const prefix = new URL(frame.prefix, location.href).href;
		if (!href.startsWith(prefix)) return null;
		// Scramjet tags navigations with internal "$..." params; hide them from the user.
		const stripInternal = (s) =>
			s.replace(/([?&])\$[\w-]+=[^&#]*/g, "$1").replace(/\?&+/, "?").replace(/&{2,}/g, "&").replace(/[?&]+(#|$)/, "$1");
		const raw = stripInternal(href.slice(prefix.length));
		return stripInternal(controller.config.codec.decode(raw));
	} catch {
		return null;
	}
}

function syncBar() {
	if (els.frame.hidden) return;
	const real = currentRealUrl();
	if (real && document.activeElement !== els.barInput && els.barInput.value !== real) els.barInput.value = real;
	try {
		const title = els.frame.contentDocument?.title;
		const want = title ? title + " · Jetstream" : "Jetstream";
		if (document.title !== want) document.title = want;
	} catch {}
}
els.frame.addEventListener("load", syncBar);
// Single-page apps change the URL with pushState, which fires no load event.
setInterval(syncBar, 1000);

function showHome() {
	els.frame.hidden = true;
	els.bar.hidden = true;
	els.home.hidden = false;
	els.frame.src = "about:blank";
	document.title = "Jetstream";
	els.homeInput.value = "";
	els.homeInput.focus();
}

els.homeForm.addEventListener("submit", (e) => { e.preventDefault(); go(els.homeInput.value); });
els.barForm.addEventListener("submit", (e) => { e.preventDefault(); els.barInput.blur(); go(els.barInput.value); });
document.querySelectorAll(".quick button").forEach((b) => b.addEventListener("click", () => go(b.dataset.url)));
$("btn-home").addEventListener("click", showHome);
$("btn-back").addEventListener("click", () => frame?.back());
$("btn-fwd").addEventListener("click", () => frame?.forward());
$("btn-reload").addEventListener("click", () => frame?.reload());
$("btn-full").addEventListener("click", () => els.frame.requestFullscreen?.());
els.barInput.addEventListener("focus", () => els.barInput.select());

// ---------- Settings ----------

function openSettings() {
	els.setWisp.value = settings.wisp;
	els.setTransport.value = settings.transport;
	els.setSearch.value = settings.search;
	els.settings.showModal();
}
$("btn-settings").addEventListener("click", openSettings);
$("btn-settings-2").addEventListener("click", openSettings);

els.settings.addEventListener("close", async () => {
	if (els.settings.returnValue !== "save") return;
	const next = {
		wisp: els.setWisp.value.trim() || DEFAULTS.wisp,
		transport: els.setTransport.value,
		search: els.setSearch.value,
	};
	const transportChanged = next.wisp !== settings.wisp || next.transport !== settings.transport;
	settings = next;
	saveSettings(settings);
	if (transportChanged && controller) {
		try {
			controller.setTransport(await makeTransport());
			frame?.reload();
		} catch (e) {
			setStatus("Error: " + e.message, true);
		}
	}
});

$("set-reset").addEventListener("click", () => {
	els.setWisp.value = DEFAULTS.wisp;
	els.setTransport.value = DEFAULTS.transport;
	els.setSearch.value = DEFAULTS.search;
});

// Opens the proxy inside an about:blank tab so the real address never shows in history.
$("set-cloak").addEventListener("click", () => {
	const w = window.open("about:blank", "_blank");
	if (!w) return alert("Pop-up blocked. Allow pop-ups for this site and try again.");
	w.document.title = "New Tab";
	const f = w.document.createElement("iframe");
	f.src = location.href;
	f.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0";
	w.document.body.style.margin = "0";
	w.document.body.appendChild(f);
});

// Allow deep links: https://you.github.io/repo/#https://example.com
window.addEventListener("hashchange", () => {
	if (location.hash.length > 1) go(decodeURIComponent(location.hash.slice(1)));
});
if (location.hash.length > 1) {
	go(decodeURIComponent(location.hash.slice(1)));
} else {
	// Warm up in the background so the first navigation is fast.
	ensureBooted().catch(() => {});
}
