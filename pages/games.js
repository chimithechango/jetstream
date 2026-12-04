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
	{ name: "Cookie Clicker", url: "https://orteil.dashnet.org/cookieclicker/", cat: "action", emoji: "🍪", c: ["#d6a05a", "#7c4a1e"], desc: "Bake cookies. Then bake a lot more cookies." },
	// Racing & sports
	{ name: "Retro Bowl", url: "https://poki.com/en/g/retro-bowl", cat: "sports", emoji: "🏈", c: ["#22c55e", "#15803d"], desc: "Run your own American football team." },
	{ name: "Basketball Stars", url: "https://poki.com/en/g/basketball-stars", cat: "sports", emoji: "🏀", c: ["#fb923c", "#c2410c"], desc: "One-on-one basketball against a friend or the computer." },
	{ name: "Moto X3M", url: "https://poki.com/en/g/moto-x3m", cat: "sports", emoji: "🏍️", c: ["#f43f5e", "#9f1239"], desc: "Stunt bike races over loops and traps." },
	{ name: "Drive Mad", url: "https://poki.com/en/g/drive-mad", cat: "sports", emoji: "🚙", c: ["#38bdf8", "#1d4ed8"], desc: "Get your truck to the finish without flipping." },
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
	{ name: "Skribbl.io", url: "https://skribbl.io/", cat: "multiplayer", emoji: "🎨", c: ["#f9a8d4", "#7c3aed"], desc: "Draw and guess with other players." },
	// Puzzle & brain
	{ name: "2048", url: "https://poki.com/en/g/2048", cat: "puzzle", emoji: "🔢", c: ["#fcd34d", "#d97706"], desc: "Slide and merge tiles to reach 2048." },
	{ name: "Tetris", url: "https://tetris.com/play-tetris", cat: "puzzle", emoji: "🧱", c: ["#22d3ee", "#7c3aed"], desc: "The official free Tetris." },
	{ name: "TETR.IO", url: "https://tetr.io/", cat: "puzzle", emoji: "🟪", c: ["#c084fc", "#581c87"], desc: "Competitive online stacking." },
	{ name: "Minesweeper Online", url: "https://minesweeper.online/", cat: "puzzle", emoji: "💣", c: ["#94a3b8", "#334155"], desc: "Classic Minesweeper with rankings." },
	{ name: "Lichess", url: "https://lichess.org/", cat: "puzzle", emoji: "♟️", c: ["#e5e7eb", "#6b7280"], desc: "Free chess against people or the computer." },
	{ name: "Little Alchemy 2", url: "https://littlealchemy2.com/", cat: "puzzle", emoji: "⚗️", c: ["#93c5fd", "#1e3a8a"], desc: "Combine elements to discover new ones." },
	// Game sites
	{ name: "Poki", url: "https://poki.com/", cat: "sites", emoji: "🎮", c: ["#3b82f6", "#1e3a8a"], desc: "Hundreds more free games." },
	{ name: "CrazyGames", url: "https://www.crazygames.com/", cat: "sites", emoji: "🕹️", c: ["#a855f7", "#4c1d95"], desc: "Thousands of browser games." },
];

const CATS = [
	["all", "All"],
	["favorites", "★ Favorites"],
	["action", "Action"],
	["sports", "Racing & sports"],
	["multiplayer", "Multiplayer"],
	["puzzle", "Puzzle"],
	["sites", "Game sites"],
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

function card(g) {
	const fav = favorites.has(g.url);
	return `<div class="game" role="link" tabindex="0" data-url="${escapeHtml(g.url)}">
		<div class="art" style="--c1:${g.c[0]};--c2:${g.c[1]}">${g.emoji}</div>
		<div class="name">${escapeHtml(g.name)}</div>
		<div class="desc">${escapeHtml(g.desc)}</div>
		<div class="tag">${escapeHtml(new URL(g.url).hostname.replace(/^www\./, ""))}</div>
		<button class="fav${fav ? " on" : ""}" title="${fav ? "Remove from favorites" : "Add to favorites"}" aria-label="Favorite">${fav ? "★" : "☆"}</button>
	</div>`;
}

function render() {
	$("chips").innerHTML = CATS.map(([id, label]) => `<button class="chip${id === cat ? " on" : ""}" data-cat="${id}">${label}</button>`).join("");
	const q = $("q").value.trim().toLowerCase();
	const match = (g) => !q || g.name.toLowerCase().includes(q) || g.desc.toLowerCase().includes(q);
	let html = "";
	if (cat === "all" && !q) {
		const recents = recent.map((u) => GAMES.find((g) => g.url === u)).filter(Boolean).slice(0, 6);
		if (recents.length) html += `<h2 class="group">Recently played</h2><div class="grid">${recents.map(card).join("")}</div>`;
		const favs = GAMES.filter((g) => favorites.has(g.url));
		if (favs.length) html += `<h2 class="group">Favorites</h2><div class="grid">${favs.map(card).join("")}</div>`;
		for (const [id, label] of CATS.slice(2)) {
			const list = GAMES.filter((g) => g.cat === id);
			html += `<h2 class="group">${label}</h2><div class="grid">${list.map(card).join("")}</div>`;
		}
	} else {
		const list = GAMES.filter((g) => (cat === "all" || (cat === "favorites" ? favorites.has(g.url) : g.cat === cat)) && match(g));
		html = list.length
			? `<div class="grid">${list.map(card).join("")}</div>`
			: `<div class="empty">${cat === "favorites" && !q ? "No favorites yet. Hover a game and click the star." : "No games match."}</div>`;
	}
	$("list").innerHTML = html;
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

$("chips").addEventListener("click", (e) => {
	const b = e.target.closest(".chip");
	if (!b) return;
	cat = b.dataset.cat;
	render();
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
