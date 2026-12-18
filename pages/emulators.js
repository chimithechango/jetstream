// jetstream://emulators: consoles and computers in the browser (same page code as Games and AI)
"use strict";

const J = parent.Jetstream;
const $ = (id) => document.getElementById(id);
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

document.documentElement.style.setProperty("--accent", J.settings.accent);

// Each opens through the proxy. Console emulators play games you load yourself; the computers
// and archives come with their own software.
const CHIMI = "https://chimithechango.github.io/";
const GAMES = [
	// Consoles
	{ name: "chimiNES", systems: ["NES"], url: CHIMI + "chimiNES/", cat: "consoles", img: CHIMI + "chimiNES/cartridge.png", emoji: "👾", c: ["#38bdf8", "#1e1b4b"], desc: "chimi's NES emulator: a console-style home screen, CRT effects, save states and 28 themes." },
	{ name: "RetroArch Web Player", systems: ["NES", "SNES", "Game Boy", "GBA", "Genesis", "N64", "PlayStation", "Arcade"], url: "https://web.libretro.com/", cat: "consoles", emoji: "🕹️", c: ["#64748b", "#0f172a"], desc: "The official RetroArch in your browser, with emulators for many consoles." },
	{ name: "webretro", systems: ["NES", "SNES", "Game Boy", "GBA", "Genesis", "N64"], url: "https://binbashbanana.github.io/webretro/", cat: "consoles", emoji: "🎮", c: ["#f97316", "#7c2d12"], desc: "RetroArch-based emulator for many consoles. Saves stay in your browser." },
	{ name: "EmulatorJS", systems: ["NES", "SNES", "Game Boy", "GBA", "Genesis", "N64", "PlayStation", "Arcade"], url: "https://demo.emulatorjs.org/", cat: "consoles", emoji: "💾", c: ["#3b82f6", "#1e3a8a"], desc: "Pick a system and load a game: NES, SNES, Game Boy, Sega and more." },
	{ name: "Afterplay.io", systems: ["Homebrew"], url: "https://afterplay.io/", cat: "consoles", emoji: "▶️", c: ["#ec4899", "#4c0519"], desc: "Buy retro games from the people who make them and play them in the browser." },
	{ name: "GBA.ninja", systems: ["GBA", "Game Boy"], url: "https://gba.ninja/", cat: "consoles", emoji: "🥷", c: ["#a78bfa", "#312e81"], desc: "A Game Boy Advance emulator. Load a game and play." },
	// Computers
	{ name: "v86", systems: ["Linux", "Windows", "DOS"], url: "https://copy.sh/v86/", cat: "computers", emoji: "🖥️", c: ["#94a3b8", "#1e293b"], desc: "An x86 PC in your browser: boots Linux, FreeDOS, old Windows and more." },
	{ name: "Infinite Mac", systems: ["Mac"], url: "https://infinitemac.org/", cat: "computers", emoji: "🍎", c: ["#e5e7eb", "#6b7280"], desc: "Classic Mac OS, from System 1 to Mac OS X, with software of the time installed." },
	{ name: "PCjs", systems: ["DOS", "Windows"], url: "https://www.pcjs.org/", cat: "computers", emoji: "📟", c: ["#fbbf24", "#78350f"], desc: "Vintage IBM PCs and other machines running their original software." },
	{ name: "js-dos", systems: ["DOS"], url: "https://js-dos.com/", cat: "computers", emoji: "⌨️", c: ["#22d3ee", "#164e63"], desc: "DOS in the browser, for old games and programs." },
	// Archives & Flash
	{ name: "MS-DOS games", systems: ["DOS"], url: "https://archive.org/details/softwarelibrary_msdos_games", cat: "archives", emoji: "📼", c: ["#60a5fa", "#172554"], desc: "The Internet Archive's library of DOS games that run right in the page." },
	{ name: "Internet Arcade", systems: ["Arcade"], url: "https://archive.org/details/internetarcade", cat: "archives", emoji: "👾", c: ["#f43f5e", "#4c0519"], desc: "Classic arcade machines preserved by the Internet Archive." },
	{ name: "Ruffle", systems: ["Flash"], url: "https://ruffle.rs/demo/", cat: "archives", emoji: "⚡", c: ["#fb923c", "#9a3412"], desc: "A Flash Player emulator: open .swf files to play old Flash games." },
];

const svg = (d) => `<svg viewBox="0 0 24 24">${d}</svg>`;
const CATS = [
	["all", "all emulators", svg('<rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />')],
	["favorites", "favorites", svg('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />')],
	["recent", "recently used", svg('<circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />')],
	["consoles", "consoles", svg('<path d="M6 8h12a4 4 0 0 1 4 4v1a4 4 0 0 1-7 2.6L14 14h-4l-1 1.6A4 4 0 0 1 2 13v-1a4 4 0 0 1 4-4z" /><path d="M7 10.5v3M5.5 12h3" />')],
	["computers", "computers", svg('<rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" />')],
	["archives", "archives & flash", svg('<rect x="3" y="4" width="18" height="5" rx="1.5" /><path d="M5 9v10h14V9M10 13h4" />')],
];

const FAV_KEY = "jetstream:emulators:favorites";
const RECENT_KEY = "jetstream:emulators:recent";
const load = (k) => {
	try {
		return JSON.parse(localStorage.getItem(k)) || [];
	} catch {
		return [];
	}
};
let favorites = new Set(load(FAV_KEY));
let recent = load(RECENT_KEY);
let cat = "all";
let system = ""; // "" = every system

// Systems you can pick at the top, in this order; each emulator lists the ones it plays.
const SYSTEMS = ["NES", "SNES", "Game Boy", "GBA", "Genesis", "N64", "PlayStation", "Arcade", "DOS", "Windows", "Mac", "Linux", "Flash", "Homebrew"];
const FEATURED = GAMES[0]; // chimiNES

function inCat(g, id) {
	if (system && !g.systems.includes(system)) return false;
	if (id === "all") return true;
	if (id === "favorites") return favorites.has(g.url);
	if (id === "recent") return recent.includes(g.url);
	return g.cat === id;
}

function card(g) {
	const fav = favorites.has(g.url);
	const host = new URL(g.url).hostname.replace(/^www\./, "");
	return `<div class="game" role="link" tabindex="0" data-url="${escapeHtml(g.url)}"${g.img ? ` data-img="${escapeHtml(g.img)}"` : ""} style="--c1:${g.c[0]};--c2:${g.c[1]}">
		<div class="art"><span class="emoji">${g.emoji}</span><img alt="" /><i class="scan"></i><span class="power" aria-hidden="true">${PLAY}</span></div>
		<div class="info">
			<div class="name">${escapeHtml(g.name)}</div>
			<div class="desc">${escapeHtml(g.desc)}</div>
			<div class="sys">${g.systems.map((x) => `<span>${escapeHtml(x)}</span>`).join("")}</div>
			<div class="tag"><i class="led"></i>${escapeHtml(host)}</div>
		</div>
		<button class="fav${fav ? " on" : ""}" title="${fav ? "remove from favorites" : "add to favorites"}" aria-label="Favorite">${fav ? "★" : "☆"}</button>
	</div>`;
}
const PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" /></svg>';

// The featured emulator, on a CRT screen.
function heroHtml() {
	const g = FEATURED;
	return `<section class="hero" style="--c1:${g.c[0]};--c2:${g.c[1]}">
		<div class="crt" role="link" tabindex="0" aria-label="Open ${escapeHtml(g.name)}" data-url="${escapeHtml(g.url)}"${g.img ? ` data-img="${escapeHtml(g.img)}"` : ""}>
			<div class="screen"><span class="emoji">${g.emoji}</span><img alt="" /><i class="scan"></i><i class="glare"></i></div>
			<div class="crt-foot"><i class="led on"></i><span>${escapeHtml(g.name)}</span></div>
		</div>
		<div class="hero-body">
			<span class="kicker">featured</span>
			<h2>${escapeHtml(g.name)}</h2>
			<p>${escapeHtml(g.desc)}</p>
			<div class="hero-actions">
				<button class="primary" data-play="${escapeHtml(g.url)}">${PLAY}power on</button>
				<button data-random>🎲 surprise me</button>
			</div>
			<ol class="steps"><li><b>1</b>pick an emulator</li><li><b>2</b>load a game you own</li><li><b>3</b>play: saves stay in your browser</li></ol>
		</div>
	</section>`;
}

function renderSystems() {
	$("systems").innerHTML = [["", "everything"], ...SYSTEMS.map((x) => [x, x])]
		.filter(([id]) => !id || GAMES.some((g) => g.systems.includes(id)))
		.map(([id, label]) => `<button data-system="${escapeHtml(id)}" class="${id === system ? "on" : ""}" aria-pressed="${id === system}">${escapeHtml(label)}</button>`)
		.join("");
}

function renderNav() {
	$("cats").innerHTML = CATS.map(([id, label, icon]) => {
		const n = id === "recent" ? recent.filter((u) => GAMES.some((g) => g.url === u)).length : GAMES.filter((g) => inCat(g, id)).length;
		return `<a data-cat="${id}" class="${id === cat ? "active" : ""}">${icon}${label}<span class="count">${n}</span></a>`;
	}).join("");
}

function render() {
	renderNav();
	renderSystems();
	const q = $("q").value.trim().toLowerCase();
	const match = (g) => !q || g.name.toLowerCase().includes(q) || g.desc.toLowerCase().includes(q);
	$("heading").textContent = q ? "search results" : system ? `plays ${system}` : CATS.find(([id]) => id === cat)[1];
	let html = cat === "all" && !q && !system ? heroHtml() : "";
	if (cat === "all" && !q) {
		for (const [id, label] of CATS.slice(3)) {
			const list = GAMES.filter((g) => inCat(g, id));
			if (list.length) html += `<h2 class="group">${label}<span>${list.length}</span></h2><div class="grid">${list.map(card).join("")}</div>`;
		}
	} else {
		let list = GAMES.filter((g) => inCat(g, q ? "all" : cat) && match(g));
		if (cat === "recent" && !q) list = recent.map((u) => GAMES.find((g) => g.url === u)).filter(Boolean);
		const empty = { favorites: "no favorites yet. hover an emulator and click the star.", recent: "emulators you open show up here." };
		html = list.length ? `<div class="grid">${list.map(card).join("")}</div>` : `<div class="empty">${(!q && !system && empty[cat]) || "nothing matches."}</div>`;
	}
	$("list").innerHTML = html;
	loadPictures();
}

// ---------- Pictures ----------
// Each game's own picture (the one the site shows when it's shared), read through the proxy and
// remembered; if a site has none, its icon. Until it arrives the card shows its emoji.
const pictureSrc = new Map(); // game url -> Promise<{ src, icon } | null>

function pictureFor(url) {
	if (!pictureSrc.has(url)) {
		pictureSrc.set(url, (async () => {
			const img = await J.pageImage(url);
			return img ? { src: await J.proxied(img) } : null;
		})().catch(() => null));
	}
	return pictureSrc.get(url);
}

function showIcon(img, url) {
	img.classList.add("icon");
	J.loadIcon(img, url, () => img.classList.add("shown"));
}

function loadPictures() {
	for (const el of document.querySelectorAll(".game, .crt")) {
		const img = el.querySelector(".art img, .screen img");
		const url = el.dataset.url;
		if (el.dataset.img) {
			img.onload = () => {
				const w = img.naturalWidth, h = img.naturalHeight;
				if (w <= 300 && Math.abs(w - h) < w * 0.15) img.classList.add("icon");
				img.classList.add("shown");
			};
			img.onerror = () => {
				img.onerror = null;
				J.proxied(el.dataset.img).then((src) => img.isConnected && (img.src = src), () => {});
			};
			img.src = el.dataset.img;
			continue;
		}
		pictureFor(url).then((pic) => {
			if (!img.isConnected) return;
			if (!pic) return showIcon(img, url);
			img.onload = () => {
				// Small square pictures are app icons: show them in the middle, not stretched.
				const w = img.naturalWidth, h = img.naturalHeight;
				if (w <= 300 && Math.abs(w - h) < w * 0.15) img.classList.add("icon");
				img.classList.add("shown");
			};
			img.onerror = () => showIcon(img, url);
			img.src = pic.src;
		});
	}
}

function play(url, inNewTab) {
	recent = [url, ...recent.filter((u) => u !== url)].slice(0, 12);
	localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
	J.open(url, { newTab: inNewTab });
}

function toggleFav(url) {
	if (favorites.has(url)) favorites.delete(url);
	else favorites.add(url);
	localStorage.setItem(FAV_KEY, JSON.stringify([...favorites]));
	render();
}

$("cats").addEventListener("click", (e) => {
	const b = e.target.closest("a[data-cat]");
	if (!b) return;
	cat = b.dataset.cat;
	$("q").value = "";
	render();
	scrollTo(0, 0);
});
$("q").addEventListener("input", render);
$("systems").addEventListener("click", (e) => {
	const b = e.target.closest("[data-system]");
	if (!b) return;
	system = b.dataset.system === system ? "" : b.dataset.system;
	render();
});
$("list").addEventListener("click", (e) => {
	if (e.target.closest("[data-random]")) return playRandom();
	const p = e.target.closest("[data-play], .crt");
	if (p) return play(p.dataset.play || p.dataset.url, e.ctrlKey || e.metaKey || e.shiftKey);
	const g = e.target.closest(".game");
	if (!g) return;
	if (e.target.closest(".fav")) return toggleFav(g.dataset.url);
	play(g.dataset.url, e.ctrlKey || e.metaKey || e.shiftKey);
});
$("list").addEventListener("auxclick", (e) => {
	const g = e.target.closest(".game");
	if (e.button === 1 && g && !e.target.closest(".fav")) {
		e.preventDefault();
		play(g.dataset.url, true);
	}
});
$("list").addEventListener("keydown", (e) => {
	const g = e.target.closest(".game");
	if (g && e.target === g && (e.key === "Enter" || e.key === " ")) {
		e.preventDefault();
		play(g.dataset.url, e.ctrlKey || e.metaKey);
	}
});
function playRandom() {
	const pool = GAMES.filter((g) => inCat(g, "all"));
	play((pool.length ? pool : GAMES)[Math.floor(Math.random() * (pool.length || GAMES.length))].url, false);
}
$("random").addEventListener("click", playRandom);

render();
$("q").focus();
