// jetstream://ai: free AI tools that work without an account (same page code as Games)
"use strict";

const J = parent.Jetstream;
const $ = (id) => document.getElementById(id);
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

document.documentElement.style.setProperty("--accent", J.settings.accent);

// Each was checked to open through the proxy and to be usable without an account.
const GAMES = [
	// Chat
	{ name: "Duck.ai", top: true, url: "https://duck.ai/", cat: "chat", emoji: "🦆", c: ["#f97316", "#c2410c"], desc: "DuckDuckGo's private AI chat: several models, chats aren't used for training." },
	{ name: "ChatGPT", top: true, url: "https://chatgpt.com/", cat: "chat", emoji: "💬", c: ["#10a37f", "#065f46"], desc: "OpenAI's assistant. Works logged out, with daily limits." },
	{ name: "Gemini", top: true, url: "https://gemini.google.com/", cat: "chat", emoji: "✨", c: ["#4f8cff", "#7c3aed"], desc: "Google's assistant. Chat without signing in." },
	{ name: "Grok", top: true, url: "https://grok.com/", cat: "chat", emoji: "🌀", c: ["#525252", "#0a0a0a"], desc: "xAI's assistant, also makes images." },
	{ name: "DeepAI Chat", url: "https://deepai.org/chat", cat: "chat", emoji: "🧠", c: ["#a855f7", "#4c1d95"], desc: "Free chat with a choice of models." },
	{ name: "Pi", url: "https://pi.ai/talk", cat: "chat", emoji: "🥧", c: ["#84cc16", "#3f6212"], desc: "A friendly, conversational personal AI." },
	{ name: "HuggingChat", url: "https://huggingface.co/chat/", cat: "chat", emoji: "🤗", c: ["#fbbf24", "#d97706"], desc: "Open-source models from Hugging Face." },
	{ name: "Arena", top: true, url: "https://lmarena.ai/", cat: "chat", emoji: "⚔️", c: ["#f43f5e", "#881337"], desc: "Ask two anonymous models at once and vote for the better answer." },
	{ name: "Kimi", url: "https://www.kimi.com/", cat: "chat", emoji: "🌙", c: ["#334155", "#020617"], desc: "Moonshot AI's assistant: long documents, slides and research." },
	{ name: "Z.ai", url: "https://chat.z.ai/", cat: "chat", emoji: "🅉", c: ["#e5e7eb", "#64748b"], desc: "Chat with Zhipu's GLM models." },
	{ name: "Venice", url: "https://venice.ai/chat", cat: "chat", emoji: "🎭", c: ["#ef4444", "#7f1d1d"], desc: "Private chat and images; chats stay in your browser." },
	// Search & answers
	{ name: "Brave Ask", url: "https://search.brave.com/ask", cat: "search", emoji: "🦁", c: ["#fb923c", "#c2410c"], desc: "Brave Search's AI answers, without profiling." },
	{ name: "Andi", url: "https://andisearch.com/", cat: "search", emoji: "🔆", c: ["#a78bfa", "#5b21b6"], desc: "A friendly AI search assistant." },
	{ name: "Felo", url: "https://felo.ai/", cat: "search", emoji: "🔎", c: ["#38bdf8", "#1d4ed8"], desc: "AI search that answers with sources." },
	// Images
	{ name: "Raphael", url: "https://raphael.app/", cat: "images", emoji: "🖼️", c: ["#f87171", "#9d174d"], desc: "Unlimited free image generation, no sign-up." },
	{ name: "DeepAI Image Generator", url: "https://deepai.org/machine-learning-model/text2img", cat: "images", emoji: "🎨", c: ["#ec4899", "#7e22ce"], desc: "Turn a text description into a picture." },
];

const svg = (d) => `<svg viewBox="0 0 24 24">${d}</svg>`;
const CATS = [
	["all", "All AI tools", svg('<rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />')],
	["favorites", "Favorites", svg('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />')],
	["recent", "Recently used", svg('<circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />')],
	["top", "Best without signing in", svg('<path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8M9.5 17h5" />')],
	["chat", "Chat", svg('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />')],
	["search", "Search & answers", svg('<circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" />')],
	["images", "Images", svg('<rect x="3" y="4" width="18" height="16" rx="2.5" /><circle cx="9" cy="10" r="2" /><path d="M21 17l-5.5-5.5L6 20" />')],
];

const FAV_KEY = "jetstream:ai:favorites";
const RECENT_KEY = "jetstream:ai:recent";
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
	// The strongest assistants that need no account: today's top models, with generous logged-out use.
	if (id === "top") return !!g.top;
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
			const list = GAMES.filter((g) => inCat(g, id));
			html += `<h2 class="group">${label}</h2><div class="grid">${list.map(card).join("")}</div>`;
		}
	} else {
		let list = GAMES.filter((g) => inCat(g, q ? "all" : cat) && match(g));
		if (cat === "recent" && !q) list = recent.map((u) => GAMES.find((g) => g.url === u)).filter(Boolean);
		const empty = { favorites: "No favorites yet. Hover a tool and click the star.", recent: "Tools you open show up here." };
		html = list.length ? `<div class="grid">${list.map(card).join("")}</div>` : `<div class="empty">${(!q && empty[cat]) || "Nothing matches."}</div>`;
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
	const pool = GAMES;
	play(pool[Math.floor(Math.random() * pool.length)].url, false);
});

render();
$("q").focus();
