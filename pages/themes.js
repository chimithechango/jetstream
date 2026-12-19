// jetstream://themes: every theme, your own ones, and the playground that makes them out of
// parts of the others (lib/theme-mix.js does the mixing, app.js keeps and applies them).
"use strict";

const J = parent.Jetstream;
const { JetMix, JetFonts, JetGreetings } = parent;
const $ = (id) => document.getElementById(id);
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const PARTS = JetMix.PARTS;

function toast(msg) {
	const t = $("toast");
	t.textContent = msg;
	t.classList.add("show");
	clearTimeout(toast.timer);
	toast.timer = setTimeout(() => t.classList.remove("show"), 2200);
}
const themeOf = (id) => J.THEMES.find((t) => t.id === id);
const hasGreetings = (id) => Object.hasOwn(JetGreetings, id);

// ---------- All themes ----------
const CATS = [
	["all", "All", () => true],
	["games", "From games", (t) => hasGreetings(t.id)],
	["dark", "Dark", (t) => t.tone !== "light"],
	["light", "Light", (t) => t.tone === "light"],
	["moving", "Animated", (t) => t.background !== "image" && t.background !== "color"],
];
let cat = "all";

function card(t, layout, active) {
	const [bg, bar, accent, text] = t.preview;
	return `<button type="button" class="theme-card${active ? " active" : ""}" data-theme="${t.id}" aria-pressed="${active}">` +
		`<span class="pv l-${layout}" style="background:${escapeHtml(bg)}">` +
		`<span class="bar" style="background:${bar}"><i class="on" style="background:${accent}"></i><i style="background:${text}"></i></span>` +
		`<span class="txt" style="color:${text}">Aa</span><span class="dot" style="background:${accent}"></span></span>` +
		`<b>${escapeHtml(t.name)}</b><small>${escapeHtml(t.desc)}</small></button>`;
}
// The themes one is made from, the one with the most parts first.
function describe(d) {
	const count = {};
	for (const { id } of PARTS) count[d.parts[id]] = (count[d.parts[id]] || 0) + 1;
	const names = Object.keys(count).sort((a, b) => count[b] - count[a]).map((id) => themeOf(id)?.name).filter(Boolean);
	return names.length > 3 ? `${names.slice(0, 3).join(", ")} and ${names.length - 3} more` : names.join(", ");
}
function renderBrowse() {
	const s = J.settings, q = $("q").value.trim().toLowerCase();
	const fits = CATS.find(([id]) => id === cat)[2];
	$("cats").innerHTML = CATS.map(([id, name]) => `<button type="button" data-cat="${id}" class="${id === cat ? "on" : ""}" aria-pressed="${id === cat}">${name}</button>`).join("");
	const list = J.THEMES.filter((t) => fits(t) && (!q || `${t.name} ${t.desc}`.toLowerCase().includes(q)));
	$("grid").innerHTML = list.map((t) => card(t, s.layout, t.id === s.theme)).join("");
	$("none").hidden = list.length > 0;
	$("mine-row").hidden = cat !== "all" || !!q;
	$("mine").innerHTML = J.customThemes.map((d) => {
		const t = { ...J.mixedTheme(d), desc: describe(d) };
		return `<div class="mine">${card(t, s.layout, t.id === s.theme)}<div class="acts"><button type="button" data-edit="${d.id}">Edit</button><button type="button" class="danger" data-delete="${d.id}">Delete</button></div></div>`;
	}).join("") + `<button type="button" class="theme-card new-card" id="new"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg><b>Build your own</b><small>Mix parts of any themes</small></button>`;
	const pictures = J.themePictureButtons("");
	$("pictures-row").hidden = !pictures || !!q;
	$("pictures").innerHTML = pictures;
	for (const b of $("pictures").children) b.classList.toggle("active", s.background === "image" && b.dataset.picture === s.bgImage);
}
$("cats").addEventListener("click", (e) => {
	const b = e.target.closest("button");
	if (!b) return;
	cat = b.dataset.cat;
	renderBrowse();
});
$("q").addEventListener("input", renderBrowse);
$("pictures").addEventListener("click", async (e) => {
	const b = e.target.closest("button");
	if (!b) return;
	await J.update({ background: "image", bgImage: b.dataset.picture });
	renderBrowse();
	toast(`Theme picture: ${b.title}.`);
});
for (const id of ["mine", "grid"]) $(id).addEventListener("click", async (e) => {
	const b = e.target.closest("button");
	if (!b) return;
	if (b.id === "new") {
		startFrom(themeOf(J.settings.theme) ? J.settings.theme : "jetstream");
		show("play");
	} else if (b.dataset.edit) {
		setDraft(J.customThemes.find((d) => d.id === b.dataset.edit));
		show("play");
	} else if (b.dataset.delete) {
		const d = J.customThemes.find((x) => x.id === b.dataset.delete);
		if (!confirm(`Delete "${d.name}"? This can't be undone.`)) return;
		await J.deleteTheme(d.id);
		if (draft.id === d.id) setDraft({ ...draft, id: "" });
		renderBrowse();
		toast(`Deleted ${d.name}.`);
	} else if (b.dataset.theme) {
		await J.applyTheme(b.dataset.theme);
		renderBrowse();
		toast(`Theme: ${J.themeById(b.dataset.theme).name}.`);
	}
});

// ---------- Playground ----------
// The theme being made is kept, so it's still here after a reload.
const DRAFT_KEY = "jetstream:themedraft";
let draft;
let part = "background";
let sheets = null;

function startFrom(id, keep = {}) {
	const parts = Object.fromEntries(PARTS.map((p) => [p.id, p.id === "greeting" && !hasGreetings(id) ? "none" : id]));
	setDraft({ id: "", name: "", ...keep, parts, colors: {} });
}
const keepDraft = () => localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
function setDraft(d) {
	const name = String(d.name || "").trim();
	draft = { ...J.cleanTheme(d), name };
	$("name").value = name;
	changed();
}
function changed() {
	keepDraft();
	if ($("play").hidden) return;
	renderParts();
	renderOptions();
	renderPreview();
	const editing = J.customThemes.some((d) => d.id === draft.id);
	$("save").textContent = editing ? "Save changes" : "Save and use";
	$("save-new").hidden = !editing;
}
function partValue(id) {
	if (id === "accent" ? draft.colors.accent : id === "colors" && (draft.colors.panel || draft.colors.text)) return "Your own";
	const v = draft.parts[id];
	return v === "own" ? "Your own" : v === "none" ? "Time of day" : themeOf(v).name;
}
function renderParts() {
	$("parts").innerHTML = PARTS.map((p) => `<button type="button" data-part="${p.id}" aria-pressed="${p.id === part}" class="${p.id === part ? "on" : ""}"><b>${escapeHtml(p.name)}</b><span>${escapeHtml(partValue(p.id))}</span></button>`).join("");
}

// The themes worth offering for a part: those that do something of their own with it.
function choices(id) {
	if (id === "greeting") return ["none", ...J.THEMES.filter((t) => hasGreetings(t.id)).map((t) => t.id)];
	if (id === "accent") {
		const seen = new Set();
		return J.THEMES.filter((t) => !seen.has(t.accent) && seen.add(t.accent)).map((t) => t.id);
	}
	if (id === "background") return J.THEMES.map((t) => t.id);
	const own = sheets ? JetMix.themesWith(sheets, id) : [];
	return ["jetstream", ...J.THEMES.filter((t) => own.includes(t.id)).map((t) => t.id)];
}

// What each choice looks like, small.
const swatch = (t, inner, style = "") => `<span class="s" style="background:${t.preview[1]};color:${t.preview[3]};--accent:${t.accent};${style}">${inner}</span>`;
const fontOf = (id) => JetMix.variable(sheets, id, "--font") || "system-ui, sans-serif";
const SAMPLE = {
	background: (t) => (J.FX_MODES.includes(t.background) ? `<span class="s hero-preview pv-${t.background}"></span>`
		: `<span class="s" style="background:${t.background === "rain" ? "url(../rain/background.webp) center / cover" : escapeHtml(t.preview[0])}"></span>`),
	colors: (t) => swatch(t, `<span class="swatches">${[t.preview[1], t.accent, t.preview[3]].map((c) => `<i style="background:${c}"></i>`).join("")}</span>`),
	accent: (t) => swatch(t, `<i class="one" style="background:${t.accent}"></i>`),
	clock: (t) => swatch(t, `<span class="ck ck-${t.id}">9:41<small class="period">PM</small></span>`),
	text: (t) => swatch(t, `<span class="aa" style="font-family:${escapeHtml(fontOf(t.id))}">Aa Bb</span>`),
	shape: (t) => miniature(t, "shape"),
	tabs: (t) => miniature(t, "tabs"),
	search: (t) => miniature(t, "search"),
	greeting: (t) => swatch(t || themeOf("jetstream"), `<span class="line">${escapeHtml(t ? JetGreetings[t.id][0] : "Good evening")}</span>`),
};
function miniature(t, kind) {
	const [scene, bar, , text] = t.preview;
	const radius = JetMix.variable(sheets, t.id, "--radius") || "16px";
	const style = (o) => escapeHtml(Object.entries(o).filter(([, v]) => v).map(([k, v]) => `${k}:${v}`).join(";"));
	const look = (which) => JetMix.look(sheets, t.id, which);
	const box = { "border-radius": `min(${radius}, 20px)`, border: `1px solid ${JetMix.variable(sheets, t.id, "--line-strong") || "rgba(255,255,255,.22)"}`, background: bar, color: text, "--accent": t.accent, "--text": text };
	let inner = `<span style="margin:auto">${t.glass ? "Glass" : "Solid"}</span>`;
	if (kind === "shape") Object.assign(box, { "box-shadow": JetMix.variable(sheets, t.id, "--shadow") }, look("box"));
	if (kind === "tabs") inner = `<span class="t" style="${style({ "border-radius": `min(${radius}, 10px)`, background: "rgba(128,128,128,.3)", "box-shadow": `inset 0 -2px 0 ${t.accent}`, ...look("tab") })}">New tab</span><span>+</span>`;
	if (kind === "search") {
		Object.assign(box, look("form"));
		inner = `<span style="opacity:.75;padding-left:4px">Search</span><span class="g" style="${style({ "border-radius": `min(${radius}, 12px)`, background: t.accent, color: JetMix.light(t.accent) ? "#111" : "#fff", ...look("go") })}">→</span>`;
	}
	return `<span class="s" style="background:${escapeHtml(scene)}"><span class="mini" style="${style(box)}">${inner}</span></span>`;
}

function renderOptions() {
	const p = PARTS.find((x) => x.id === part), c = draft.colors;
	$("part-name").textContent = p.name;
	$("part-desc").textContent = p.desc + ".";
	const now = J.mixedTheme(J.cleanTheme(draft));
	const picker = (key, label, value, or) => `<label class="color-btn"><input type="color" data-own="${key}" value="${JetMix.isHex(value) ? value : or}" />${label}</label>`;
	const own = [];
	if (part === "accent") own.push(picker("accent", "Your own colour", now.accent, "#8cc4ff"));
	if (part === "colors") {
		own.push(picker("panel", "Your own panels", now.preview[1], now.tone === "light" ? "#ffffff" : "#141a24"), picker("text", "Your own text", now.preview[3], now.tone === "light" ? "#1a1f29" : "#e8edf4"));
	}
	const ownColor = part === "accent" ? c.accent : part === "colors" && (c.panel || c.text);
	if (ownColor) own.push(`<button type="button" data-clear>Use the theme's</button>`);
	if (part === "background") own.push(`<button type="button" data-bg title="Keeps the background you have now, with its settings">Use my current background</button>`);
	$("own").innerHTML = own.join("");
	if (!sheets && !["background", "accent", "greeting"].includes(part)) return void ($("opts").innerHTML = "");
	$("opts").innerHTML = choices(part).map((id) => {
		const t = themeOf(id), on = draft.parts[part] === id && !ownColor;
		return `<button type="button" class="opt${on ? " active" : ""}" data-pick="${id}" aria-pressed="${on}">${SAMPLE[part](t)}<b>${escapeHtml(t ? t.name : "Time of day")}</b></button>`;
	}).join("");
	if (part === "clock" || part === "text") loadSampleFonts();
}
// Every theme's clock and text fonts, with only the letters the samples need.
function loadSampleFonts() {
	if ($("sample-fonts")) return;
	const specs = [...new Set(J.THEMES.flatMap((t) => JetFonts.THEME_FONTS[t.id] || []))];
	const link = document.createElement("link");
	link.id = "sample-fonts";
	link.rel = "stylesheet";
	link.href = "https://fonts.googleapis.com/css2?" + ["Bricolage+Grotesque:wght@400..800", ...specs].map((f) => "family=" + f).join("&") + "&text=" + encodeURIComponent("0123456789:PMAaBb ") + "&display=swap";
	const style = document.createElement("style");
	style.textContent = JetMix.fontFaces(sheets, "../") + "\n" + J.THEMES.map((t) => JetMix.clockSample(sheets, t.id, ".opt .ck-" + t.id, "../")).join("\n");
	document.head.append(link, style);
}

// ---------- The preview ----------
const frame = $("preview");
let previewReady = false;
let previewRun = 0;
function fitPreview() {
	frame.style.transform = `scale(${$("stage").clientWidth / 1280})`;
}
new ResizeObserver(fitPreview).observe($("stage"));

async function renderPreview() {
	if (!previewReady || $("play").hidden) return;
	const run = ++previewRun;
	const t = J.mixedTheme(J.cleanTheme(draft));
	const now = J.settings;
	const s = { ...now, bgGradient: true, bgColor1: t.bgColor1 || now.bgColor1, bgColor2: t.bgColor2 || now.bgColor2, ...t.extra, background: t.background, accent: t.accent };
	const picture = s.background === "image" && s.bgImage?.startsWith("builtin:") ? J.builtinBgUrl(s.bgImage) : "";
	let css, url = picture;
	try {
		css = await J.compileTheme(t);
		if (!url && J.usesPicture(s)) url = (draft.parts.background === "own" && (await J.backgroundImageUrl())) || "./rain/background.webp";
	} catch {
		return toast("The preview couldn't load. Check your connection and reload.");
	}
	if (run !== previewRun) return; // something else was picked meanwhile
	const doc = frame.contentDocument, root = doc.documentElement, Fx = frame.contentWindow.FxBackground;
	Object.assign(root.dataset, { theme: "custom", tone: t.tone, layout: now.layout, bg: s.background, picture: picture.match(/(\w+)\.webp$/)?.[1] || "" });
	root.classList.toggle("lc", now.lowercase !== false);
	root.classList.toggle("no-glass", !t.glass);
	root.style.setProperty("--accent", t.accent);
	doc.getElementById("mix-css").textContent = css.main;
	J.mixFonts(draft, "draft");
	JetFonts.apply(doc, { theme: "draft", font: "theme", clockFont: "theme", fontScale: now.fontScale });
	doc.getElementById("greeting").textContent = JetGreetings[t.greeting]?.[0] || "Good evening";
	// The background. Effects move; Rain, Fluid, Snow and the like show a still.
	const effect = J.FX_MODES.includes(s.background), fx = doc.getElementById("fx");
	doc.getElementById("bg").style.background = url ? `#1b2430 url("${url}") center / cover no-repeat`
		: s.background === "color" || s.background === "snow" ? (s.bgGradient === false ? s.bgColor1 : `linear-gradient(160deg, ${s.bgColor1}, ${s.bgColor2})`)
		: effect ? "#000" : s.background === "none" ? "var(--bg)" : t.preview[0];
	fx.classList.toggle("off", !effect);
	if (effect) {
		Fx.init(fx);
		Fx.set(s.background, J.fxOptions(s));
		Fx.play();
	} else Fx.pause();
}
function previewLoaded() {
	const doc = frame.contentDocument;
	if (previewReady || doc?.readyState !== "complete" || !doc.getElementById("sc-grid")) return;
	previewReady = true;
	doc.getElementById("sc-grid").innerHTML = J.shortcuts.slice(0, 7).map((s) => `<div class="sc"><span class="ico"><svg viewBox="0 0 24 24" style="color:#5a6472"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></svg></span><span class="name">${escapeHtml(s.name)}</span></div>`).join("");
	renderPreview();
}
frame.addEventListener("load", previewLoaded);

// ---------- Picking ----------
$("parts").addEventListener("click", (e) => {
	const b = e.target.closest("button");
	if (!b) return;
	part = b.dataset.part;
	renderParts();
	renderOptions();
});
$("opts").addEventListener("click", (e) => {
	const b = e.target.closest("button");
	if (!b) return;
	draft.parts[part] = b.dataset.pick;
	// Picking a theme's colours replaces your own ones.
	if (part === "background") delete draft.bg;
	clearOwn();
	changed();
});
function clearOwn() {
	for (const k of { accent: ["accent"], colors: ["panel", "text"] }[part] || []) delete draft.colors[k];
}
$("own").addEventListener("click", (e) => {
	if (e.target.closest("[data-bg]")) {
		draft.parts.background = "own";
		draft.bg = J.currentBackground();
	} else if (e.target.closest("[data-clear]")) clearOwn();
	else return;
	changed();
});
// While you drag in the colour picker only the preview follows; the rest catches up at the end.
$("own").addEventListener("input", (e) => {
	if (!e.target.dataset.own) return;
	draft.colors[e.target.dataset.own] = e.target.value;
	renderPreview();
});
$("own").addEventListener("change", (e) => e.target.dataset.own && changed());

$("random").addEventListener("click", () => {
	const any = (list) => list[Math.floor(Math.random() * list.length)];
	const parts = Object.fromEntries(PARTS.map((p) => [p.id, any(choices(p.id))]));
	// Dark goes with dark and light with light, and the accent comes from the colours or the background.
	const tone = themeOf(parts.background).tone;
	parts.colors = any(choices("colors").filter((id) => themeOf(id).tone === tone));
	parts.accent = any([parts.colors, parts.background]);
	setDraft({ id: draft.id, name: draft.name, parts, colors: {} });
});
$("start").innerHTML = `<option value="">Start from…</option>` + J.THEMES.map((t) => `<option value="${t.id}">${escapeHtml(t.name)}</option>`).join("");
$("start").addEventListener("change", () => {
	const id = $("start").value;
	if (id) startFrom(id, { id: draft.id, name: draft.name });
	$("start").value = "";
});

// ---------- Saving ----------
$("name").addEventListener("input", () => {
	draft.name = $("name").value.trim();
	keepDraft();
});
// A name that isn't taken: "My theme", "My theme 2"…
function freeName(name, id) {
	const taken = new Set(J.customThemes.filter((d) => d.id !== id).map((d) => d.name));
	let out = name;
	for (let n = 2; taken.has(out); n++) out = `${name.slice(0, 26)} ${n}`;
	return out;
}
async function save(asNew) {
	const id = asNew ? "" : draft.id;
	const saved = await J.saveTheme({ ...draft, id, name: freeName($("name").value.trim() || "My theme", id) });
	await J.applyTheme(saved);
	setDraft(J.customThemes.find((d) => d.id === saved));
	toast(`Saved ${draft.name}. It's on now.`);
}
$("save").addEventListener("click", () => save(false));
$("save-new").addEventListener("click", () => save(true));
$("name").addEventListener("keydown", (e) => e.key === "Enter" && save(false));

// ---------- Start ----------
function show(view) {
	$("browse").hidden = view !== "browse";
	$("play").hidden = view !== "play";
	for (const b of document.querySelectorAll(".views button")) {
		b.classList.toggle("on", b.dataset.view === view);
		b.setAttribute("aria-pressed", b.dataset.view === view);
	}
	$("title").textContent = view === "play" ? "Playground" : "Themes";
	if (view === "play") {
		fitPreview();
		changed();
	} else renderBrowse();
	scrollTo(0, 0);
}
document.querySelector(".views").addEventListener("click", (e) => {
	const b = e.target.closest("button");
	if (b) show(b.dataset.view);
});
let kept = null;
try {
	kept = JSON.parse(localStorage.getItem(DRAFT_KEY));
} catch {}
if (kept?.parts) setDraft(kept);
else startFrom(themeOf(J.settings.theme) ? J.settings.theme : "jetstream");
show("browse");
previewLoaded();
J.loadThemeSheets().then((s) => {
	sheets = s;
	if (!$("play").hidden) renderOptions();
}).catch(() => toast("The themes couldn't load. Check your connection and reload."));
// Keep in step with changes made elsewhere.
addEventListener("focus", () => $("browse").hidden || renderBrowse());
