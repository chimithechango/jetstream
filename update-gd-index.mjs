// Builds pages/gd-index.json: a search index of GameDistribution's whole catalogue, used by the
// search box on jetstream://games. GameDistribution's public catalogue feed can't search, so this
// downloads every page of it once (about 220 pages of 100 games) and keeps what search needs.
//
//   node update-gd-index.mjs
//
// Run it again now and then to pick up new games. Games published after the index was made are
// still found: the Games page reads the newest pages of the feed until it reaches the index.
import { writeFile } from "node:fs/promises";

const FEED = "https://catalog.api.gamedistribution.com/api/v2.0/rss/All/";
const OUT = new URL("./pages/gd-index.json", import.meta.url);
const PER_PAGE = 100;
const PARALLEL = 6;

async function page(n) {
	const url = `${FEED}?format=json&collection=all&amount=${PER_PAGE}&page=${n}`;
	for (let attempt = 1; ; attempt++) {
		try {
			const r = await fetch(url);
			if (!r.ok) throw new Error(`HTTP ${r.status}`);
			return await r.json();
		} catch (err) {
			if (attempt >= 5) throw new Error(`page ${n}: ${err.message}`);
			await new Promise((res) => setTimeout(res, 1000 * attempt));
		}
	}
}

const pages = [];
let next = 1;
let end = Infinity;
async function worker() {
	while (next < end) {
		const n = next++;
		const items = await page(n);
		pages[n] = items;
		if (items.length < PER_PAGE) end = Math.min(end, n + 1);
		if (n % 20 === 0) console.log(`page ${n}…`);
	}
}
await Promise.all(Array.from({ length: PARALLEL }, worker));

// Categories are stored once and referred to by number.
const cats = [];
const catNo = new Map();
const games = [];
const seen = new Set();
const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();
for (const items of pages) {
	for (const g of items || []) {
		const id = String(g.Md5 || "");
		if (!/^[0-9a-f]{32}$/.test(id) || seen.has(id)) continue;
		if (g.Url !== `https://html5.gamedistribution.com/${id}/`) continue; // only games that open the usual way
		seen.add(id);
		const c = (g.Category || []).map((name) => {
			if (!catNo.has(name)) {
				catNo.set(name, cats.length);
				cats.push(name);
			}
			return catNo.get(name);
		});
		// Tags help search ("sudoku", "zombie"); "No Blood" and the like don't.
		const tags = [...new Set((g.Tag || []).map((t) => clean(t).toLowerCase()).filter((t) => t && t.length <= 24 && !/^(no blood|kids friendly|html5|mobile)$/.test(t)))].slice(0, 8);
		const pic = (g.Asset || []).find((a) => a.includes("-512x384.")) || "";
		// The picture is <id>-512x384.jpg or .jpeg for nearly every game: 1 means .jpeg; anything else
		// is stored as its name.
		const entry = [id, clean(g.Title), c, tags.join(" ")];
		const base = `https://img.gamedistribution.com/${id}-512x384.`;
		if (pic === base + "jpeg") entry.push(1);
		else if (pic && pic !== base + "jpg") entry.push(pic.replace("https://img.gamedistribution.com/", ""));
		games.push(entry);
	}
}

const index = { made: new Date().toISOString().slice(0, 10), cats, games };
await writeFile(OUT, JSON.stringify(index));
console.log(`${games.length} games, ${cats.length} categories → pages/gd-index.json`);
