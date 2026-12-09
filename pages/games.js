// jetstream://games
"use strict";

const J = parent.Jetstream;
const $ = (id) => document.getElementById(id);
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

document.documentElement.style.setProperty("--accent", J.settings.accent);

// Each was checked to load through the proxy. Made and hosted by their own developers.
const GAMES = [
	// Action & arcade
	{ name: "Subway Surfers", url: "https://poki.com/en/g/subway-surfers", cat: "action", emoji: "🏄", c: ["#ff9a3c", "#e2463f"], desc: "Dodge trains and grab coins in the endless runner." },
	{ name: "Temple Run 2", url: "https://poki.com/en/g/temple-run-2", cat: "action", emoji: "🏃", c: ["#e0a43a", "#7a4a1d"], desc: "Run, jump and slide away from the temple guardian." },
	{ name: "Stickman Hook", url: "https://poki.com/en/g/stickman-hook", cat: "action", emoji: "🪝", c: ["#8b5cf6", "#3b82f6"], desc: "Swing from hook to hook to reach the finish." },
	{ name: "Chrome Dino", url: "https://chromedino.com/", cat: "action", emoji: "🦖", c: ["#9ca3af", "#4b5563"], desc: "The no-internet dinosaur. Jump the cacti." },
	{ name: "Pac-Man", url: "https://www.google.com/logos/2010/pacman10-i.html", cat: "action", emoji: "🟡", c: ["#facc15", "#1e3a8a"], desc: "Google's playable Pac-Man doodle." },
	{ name: "Google Snake", url: "https://www.google.com/fbx?fbx=snake_arcade", cat: "action", emoji: "🐍", c: ["#4ade80", "#15803d"], desc: "Google's Snake: eat the apples, don't bite your tail." },
	{ name: "Cookie Clicker", url: "https://orteil.dashnet.org/cookieclicker/", cat: "action", emoji: "🍪", c: ["#d6a05a", "#7c4a1e"], desc: "Bake cookies. Then bake a lot more cookies." },
	// Racing & sports
	{ name: "Retro Bowl", url: "https://poki.com/en/g/retro-bowl", cat: "sports", emoji: "🏈", c: ["#22c55e", "#15803d"], desc: "Run your own American football team." },
	{ name: "Basketball Stars", url: "https://poki.com/en/g/basketball-stars", cat: "sports", emoji: "🏀", c: ["#fb923c", "#c2410c"], desc: "One-on-one basketball against a friend or the computer." },
	{ name: "Moto X3M", url: "https://poki.com/en/g/moto-x3m", cat: "sports", emoji: "🏍️", c: ["#f43f5e", "#9f1239"], desc: "Stunt bike races over loops and traps." },
	{ name: "Drive Mad", url: "https://poki.com/en/g/drive-mad", cat: "sports", emoji: "🚙", c: ["#38bdf8", "#1d4ed8"], desc: "Get your truck to the finish without flipping." },
	{ name: "Slow Roads", url: "https://slowroads.io/", cat: "sports", emoji: "🛣️", c: ["#fda4af", "#7c3aed"], desc: "A relaxing endless drive through scenery." },
	{ name: "Smash Karts", url: "https://smashkarts.io/", cat: "multiplayer", emoji: "🏎️", c: ["#facc15", "#ea580c"], desc: "Kart battles with rockets and mines, online." },
	// Multiplayer .io
	{ name: "Slither.io", url: "https://slither.io/", cat: "multiplayer", emoji: "🐍", c: ["#4ade80", "#0f766e"], desc: "Grow the longest snake in the arena." },
	{ name: "Diep.io", url: "https://diep.io/", cat: "multiplayer", emoji: "🔺", c: ["#60a5fa", "#4338ca"], desc: "Upgrade your tank and take over the map." },
	{ name: "Paper.io 2", url: "https://paper-io.com/", cat: "multiplayer", emoji: "🟥", c: ["#f87171", "#b91c1c"], desc: "Claim territory without getting cut off." },
	{ name: "Bloxd.io", url: "https://bloxd.io/", cat: "multiplayer", emoji: "⛏️", c: ["#84cc16", "#3f6212"], desc: "Block-building, parkour and minigames online." },
	{ name: "Shell Shockers", url: "https://shellshock.io/", cat: "multiplayer", emoji: "🥚", c: ["#fde68a", "#d97706"], desc: "First-person egg battles." },
	{ name: "Venge.io", url: "https://venge.io/", cat: "multiplayer", emoji: "🎯", c: ["#a78bfa", "#6d28d9"], desc: "Fast online arena matches." },
	{ name: "Zombs Royale", url: "https://zombsroyale.io/", cat: "multiplayer", emoji: "🪂", c: ["#2dd4bf", "#0e7490"], desc: "100-player 2D battle royale." },
	{ name: "Bonk.io", url: "https://bonk.io/", cat: "multiplayer", emoji: "⚽", c: ["#f472b6", "#be185d"], desc: "Physics balls knocking each other off the map." },
	{ name: "Narrow.One", url: "https://narrow.one/", cat: "multiplayer", emoji: "🏹", c: ["#a3e635", "#4d7c0f"], desc: "Capture-the-flag with bows and arrows." },
	{ name: "Territorial.io", url: "https://territorial.io/", cat: "multiplayer", emoji: "🗺️", c: ["#86efac", "#166534"], desc: "Expand your territory and conquer the map." },
	{ name: "Skribbl.io", url: "https://skribbl.io/", cat: "multiplayer", emoji: "🎨", c: ["#f9a8d4", "#7c3aed"], desc: "Draw and guess with other players." },
	// Puzzle & brain
	{ name: "2048", url: "https://play2048.co/", cat: "puzzle", emoji: "🔢", c: ["#fcd34d", "#d97706"], desc: "Slide and merge tiles to reach 2048. The original, by its creator." },
	{ name: "Tetris", url: "https://tetris.com/play-tetris", cat: "puzzle", emoji: "🧱", c: ["#22d3ee", "#7c3aed"], desc: "The official free Tetris." },
	{ name: "TETR.IO", url: "https://tetr.io/", cat: "puzzle", emoji: "🟪", c: ["#c084fc", "#581c87"], desc: "Competitive online stacking." },
	{ name: "Minesweeper Online", url: "https://minesweeper.online/", cat: "puzzle", emoji: "💣", c: ["#94a3b8", "#334155"], desc: "Classic Minesweeper with rankings." },
	{ name: "Lichess", url: "https://lichess.org/", cat: "puzzle", emoji: "♟️", c: ["#e5e7eb", "#6b7280"], desc: "Free chess against people or the computer." },
	{ name: "Chess vs Computer", url: "https://www.chess.com/play/computer", cat: "puzzle", emoji: "🤖", c: ["#86efac", "#3f6212"], desc: "Chess.com's bots, from beginner to master." },
	{ name: "Solitaire", url: "https://www.solitaired.com/", cat: "puzzle", emoji: "🃏", c: ["#4ade80", "#14532d"], desc: "Klondike solitaire and many other card games." },
	{ name: "Universal Paperclips", url: "https://www.decisionproblem.com/paperclips/index2.html", cat: "puzzle", emoji: "📎", c: ["#e5e7eb", "#475569"], desc: "Make paperclips. Then make all the paperclips." },
	{ name: "Little Alchemy 2", url: "https://littlealchemy2.com/", cat: "puzzle", emoji: "⚗️", c: ["#93c5fd", "#1e3a8a"], desc: "Combine elements to discover new ones." },
	// Just for fun
	{ name: "Quick, Draw!", url: "https://quickdraw.withgoogle.com/", cat: "fun", emoji: "✏️", c: ["#fde047", "#ca8a04"], desc: "Doodle, and see if Google's AI can guess what it is." },
	{ name: "Sandspiel", url: "https://sandspiel.club/", cat: "fun", emoji: "⏳", c: ["#fcd9a8", "#b45309"], desc: "A falling-sand toy: water, fire, plants and more." },
	{ name: "Neal.fun", url: "https://neal.fun/", cat: "fun", emoji: "🎡", c: ["#93c5fd", "#7c3aed"], desc: "Dozens of clever little games and toys." },
	// Game sites
	{ name: "Poki", url: "https://poki.com/", cat: "sites", emoji: "🎮", c: ["#3b82f6", "#1e3a8a"], desc: "Hundreds more free games." },
	{ name: "CrazyGames", url: "https://www.crazygames.com/", cat: "sites", emoji: "🕹️", c: ["#a855f7", "#4c1d95"], desc: "Thousands of browser games." },
];

const svg = (d) => `<svg viewBox="0 0 24 24">${d}</svg>`;
const CATS = [
	["all", "All games", svg('<rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />')],
	["favorites", "Favorites", svg('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />')],
	["recent", "Recently played", svg('<circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />')],
	["action", "Action", svg('<path d="M13 2L4 14h7l-1 8 9-12h-7z" />')],
	["sports", "Racing & sports", svg('<circle cx="12" cy="12" r="9" /><path d="M12 3v18M3 12h18" />')],
	["multiplayer", "Multiplayer", svg('<circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6" />')],
	["puzzle", "Puzzle", svg('<path d="M10 3h4v3a2 2 0 1 0 4 0V3h3v7h-3a2 2 0 1 0 0 4h3v7h-7v-3a2 2 0 1 0-4 0v3H3v-7h3a2 2 0 1 0 0-4H3V3z" />')],
	["fun", "Just for fun", svg('<circle cx="12" cy="12" r="9" /><path d="M8 14a4.5 4.5 0 0 0 8 0" /><path d="M9 9.5h.01M15 9.5h.01" />')],
	["sites", "Game sites", svg('<circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />')],
];

const FAV_KEY = "jetstream:games:favorites";
const RECENT_KEY = "jetstream:games:recent";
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

function inCat(g, id) {
	if (id === "all") return true;
	if (id === "favorites") return favorites.has(g.url);
	if (id === "recent") return recent.includes(g.url);
	return g.cat === id;
}

function card(g) {
	const fav = favorites.has(g.url);
	return `<div class="game" role="link" tabindex="0" data-url="${escapeHtml(g.url)}">
		<div class="art" style="--c1:${g.c[0]};--c2:${g.c[1]}"><span class="emoji">${g.emoji}</span><img alt="" /></div>
		<div class="info">
			<div class="name">${escapeHtml(g.name)}</div>
			<div class="desc">${escapeHtml(g.desc)}</div>
			<div class="tag">${escapeHtml(new URL(g.url).hostname.replace(/^www\./, ""))}</div>
		</div>
		<button class="fav${fav ? " on" : ""}" title="${fav ? "Remove from favorites" : "Add to favorites"}" aria-label="Favorite">${fav ? "★" : "☆"}</button>
	</div>`;
}

function renderNav() {
	$("cats").innerHTML = CATS.map(([id, label, icon]) => {
		const n = id === "recent" ? recent.filter((u) => GAMES.some((g) => g.url === u)).length : GAMES.filter((g) => inCat(g, id)).length;
		return `<a data-cat="${id}" class="${id === cat ? "active" : ""}">${icon}${label}<span class="count">${n}</span></a>`;
	}).join("");
}

function render() {
	renderNav();
	const q = $("q").value.trim().toLowerCase();
	const match = (g) => !q || g.name.toLowerCase().includes(q) || g.desc.toLowerCase().includes(q);
	$("heading").textContent = q ? "Search results" : CATS.find(([id]) => id === cat)[1];
	let html = "";
	if (cat === "all" && !q) {
		for (const [id, label] of CATS.slice(3)) {
			const list = GAMES.filter((g) => g.cat === id);
			html += `<h2 class="group">${label}</h2><div class="grid">${list.map(card).join("")}</div>`;
		}
	} else {
		let list = GAMES.filter((g) => inCat(g, q ? "all" : cat) && match(g));
		if (cat === "recent" && !q) list = recent.map((u) => GAMES.find((g) => g.url === u)).filter(Boolean);
		const empty = { favorites: "No favorites yet. Hover a game and click the star.", recent: "Games you play show up here." };
		html = list.length ? `<div class="grid">${list.map(card).join("")}</div>` : `<div class="empty">${(!q && empty[cat]) || "No games match."}</div>`;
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
	for (const el of document.querySelectorAll(".game")) {
		const img = el.querySelector(".art img");
		const url = el.dataset.url;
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
$("list").addEventListener("click", (e) => {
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
$("random").addEventListener("click", () => {
	const pool = GAMES.filter((g) => g.cat !== "sites");
	play(pool[Math.floor(Math.random() * pool.length)].url, false);
});

render();
$("q").focus();
