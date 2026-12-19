// jetstream://settings — talks to the main page through window.parent.Jetstream.
"use strict";

const J = parent.Jetstream;
const $ = (id) => document.getElementById(id);
if (!J) document.body.innerHTML = "<p style='padding:30px'>Open this page from [jetstream]'s ⚙ button.</p>";

function toast(msg) {
	const t = $("toast");
	t.textContent = msg;
	t.classList.add("show");
	clearTimeout(toast.timer);
	toast.timer = setTimeout(() => t.classList.remove("show"), 2200);
}

const fmtBytes = (n) => (n == null ? "?" : n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// ---------- Generic binding: every [data-key] control mirrors one setting ----------

const controls = [...document.querySelectorAll("[data-key]")];

function readControl(el) {
	if (el.type === "checkbox") return el.checked;
	if (el.type === "range") return +el.value;
	return el.value.trim();
}
function writeControl(el, v) {
	if (el.type === "checkbox") el.checked = !!v;
	else el.value = v ?? "";
}

// Sliders: fill the track up to the thumb.
function paintRange(el) {
	const min = +el.min || 0, max = +el.max || 100;
	el.style.setProperty("--p", ((el.value - min) / (max - min)) * 100 + "%");
}
document.addEventListener("input", (e) => {
	if (e.target.type !== "range") return;
	paintRange(e.target);
	const pill = document.querySelector(`[data-value-for="${e.target.dataset.key}"]`);
	if (pill) pill.textContent = e.target.value;
});

function fill() {
	const s = J.settings;
	for (const el of controls) if (document.activeElement !== el) writeControl(el, s[el.dataset.key]);
	for (const v of document.querySelectorAll("[data-value-for]")) v.textContent = s[v.dataset.valueFor];
	for (const r of document.querySelectorAll('input[type="range"]')) paintRange(r);
	document.documentElement.style.setProperty("--accent", s.accent);
	document.documentElement.classList.toggle("no-glow", s.pageGlow === false);
	if (fill.pic !== s.bgImage) {
		fill.pic = s.bgImage;
		refreshPicture();
	}
	for (const b of document.querySelectorAll(".bg-mode")) b.classList.toggle("active", b.dataset.mode === s.background);
	paintColorPreview();
	$("bg-source").textContent = s.bgImage === "upload" ? "Your own picture" : s.bgImage ? s.bgImage : "Built-in photo";
	if (document.activeElement !== $("bg-url")) $("bg-url").value = /^https?:/i.test(s.bgImage) ? s.bgImage : "";
	$("panic-record").textContent = s.panicKey || "Click to set";
	$("cloak-preset").value = cloakPresetFor(s);
	showCloakIcon(s);
	renderThemeCards(s.layout);
	paintFonts(s);
	paintYtPreset(s.ytFrontend);
	for (const c of document.querySelectorAll(".theme-card")) c.classList.toggle("active", c.dataset.theme === s.theme);
	const pictures = J.themePictureButtons("");
	$("theme-pictures-row").hidden = !pictures;
	if ($("theme-pictures").dataset.theme !== s.theme) ($("theme-pictures").dataset.theme = s.theme), ($("theme-pictures").innerHTML = pictures);
	for (const b of $("theme-pictures").children) b.classList.toggle("active", s.background === "image" && b.dataset.picture === s.bgImage);
	for (const b of document.querySelectorAll("#gallery button")) b.classList.toggle("active", b.dataset.url === s.bgImage);
	const photo = J.BG_GALLERY.find((p) => galleryValue(p) === s.bgImage);
	if (photo) $("bg-source").textContent = "Gallery: " + photo.name;
	refreshConditions(s);
}

// Rows marked data-show-if="key=a|b" only show when that setting has one of those values.
function refreshConditions(s) {
	const state = { ...s, usesCustomFont: s.font === "custom" || s.clockFont === "custom", cloakCustom: $("cloak-preset").value === "custom", usesPicture: J.usesPicture(s) };
	// Several conditions can be joined with "&": all of them must hold.
	for (const row of document.querySelectorAll("[data-show-if]")) {
		row.hidden = !row.dataset.showIf.split("&").every((cond) => {
			const [key, vals] = cond.split("=");
			return vals.split("|").includes(String(state[key]));
		});
	}
	// The background's own settings sit in one box, titled with its name.
	const opts = $("bg-options");
	opts.hidden = ![...opts.querySelectorAll(".setting")].some((r) => !r.hidden && !r.classList.contains("hidden-by-search"));
	$("bg-options-title").textContent = (BG_NAMES[s.background] || "Background") + " settings";
}

for (const el of controls) {
	// Text boxes save when you leave them (or press Enter); everything else saves as you change it.
	const lazy = el.type === "text" || el.type === "url" || el.hasAttribute("data-lazy");
	el.addEventListener(lazy ? "change" : "input", async () => {
		const key = el.dataset.key;
		const value = readControl(el);
		if (key === "customSearch" && value && !value.includes("%s")) return toast("The search URL needs %s where the words go.");
		await J.update({ [key]: value });
		fill();
		if (key === "wisp" || key === "transport" || key === "connections") toast("Reconnected with the new connection settings.");
	});
}

// ---------- Language list ----------

$("lang").innerHTML =
	`<option value="auto">Automatic (${escapeHtml(navigator.language)})</option>` +
	J.LANGUAGES.map((l) => `<option value="${l.tag}">${escapeHtml(l.name)}</option>`).join("");

// ---------- Fonts ----------
const JF = parent.JetFonts;
const fontStack = (id, s) => {
	if (id === "custom") return JF.cleanName(s.customFont) ? `"${JF.cleanName(s.customFont)}", system-ui, sans-serif` : "system-ui, sans-serif";
	return JF.FONTS.find((f) => f.id === id)?.stack || "";
};
if (JF) {
	JF.loadAll(document);
	const groups = [...new Set(JF.FONTS.map((f) => f.group))];
	const tile = (id, name, stack, aa = "Aa") =>
		`<button class="font-tile" role="radio" data-font="${id}" style="${stack ? `font-family:${escapeHtml(stack)}` : ""}"><span class="aa">${aa}</span><small>${escapeHtml(name)}</small></button>`;
	$("font-grid").innerHTML =
		tile("theme", "Theme's font", "", "✦") +
		tile("custom", "Custom (Google)", "", "+") +
		groups.map((g) => `<div class="fg-title">${escapeHtml(g)}</div>` + JF.FONTS.filter((f) => f.group === g).map((f) => tile(f.id, f.name, f.stack)).join("")).join("");
	$("clock-font").innerHTML =
		`<option value="theme">Theme's font</option>` +
		groups.map((g) => `<optgroup label="${escapeHtml(g)}">${JF.FONTS.filter((f) => f.group === g).map((f) => `<option value="${f.id}">${escapeHtml(f.name)}</option>`).join("")}</optgroup>`).join("") +
		`<option value="custom">Custom (Google font)</option>`;
	$("font-grid").addEventListener("click", async (e) => {
		const b = e.target.closest("[data-font]");
		if (!b) return;
		await J.update({ font: b.dataset.font });
		fill();
		if (b.dataset.font === "custom") document.querySelector('[data-key="customFont"]').focus();
	});
	$("font-reset").addEventListener("click", async () => {
		await J.update({ font: "theme", clockFont: "theme", fontScale: 100 });
		fill();
		toast("Fonts are back to your theme's.");
	});
} else {
	$("fonts").hidden = true;
}
function paintFonts(s) {
	if (!JF) return;
	for (const b of document.querySelectorAll(".font-tile")) {
		const on = b.dataset.font === (s.font || "theme");
		b.classList.toggle("active", on);
		b.setAttribute("aria-checked", on);
	}
	const custom = JF.cleanName(s.customFont);
	const ct = document.querySelector('.font-tile[data-font="custom"]');
	ct.querySelector("small").textContent = custom ? custom : "Custom (Google)";
	ct.style.fontFamily = custom ? fontStack("custom", s) : "";
	if (custom) ct.querySelector(".aa").textContent = "Aa";
	$("fp-clock").style.fontFamily = s.clockFont && s.clockFont !== "theme" ? fontStack(s.clockFont, s) : "";
	$("font-preview").querySelector(".fp-text").style.fontFamily = s.font && s.font !== "theme" ? fontStack(s.font, s) : "";
}

// ---------- Themes ----------
// The cards preview each theme with your own layout, which a theme doesn't change.
let themeCardsLayout = null;
function renderThemeCards(layout) {
	if (layout === themeCardsLayout) return;
	themeCardsLayout = layout;
	$("theme-grid").innerHTML = J.THEMES.map((t) => themeCard(t, layout)).join("");
}
const themeCard = (t, layout) => {
	const [bg, bar, accent, text] = t.preview;
	return `<button type="button" class="theme-card" data-theme="${t.id}">` +
		`<span class="pv l-${layout}" style="background:${bg}">` +
		`<span class="bar" style="background:${bar}"><i class="on" style="background:${accent}"></i><i style="background:${text}"></i></span>` +
		`<span class="txt" style="color:${text}">Aa</span><span class="dot" style="background:${accent}"></span></span>` +
		`<b>${escapeHtml(t.name)}</b><small>${escapeHtml(t.desc)}</small></button>`;
};
renderThemeCards(J.settings.layout);
$("theme-pictures").addEventListener("click", async (e) => {
	const b = e.target.closest("button");
	if (!b) return;
	await J.update({ background: "image", bgImage: b.dataset.picture });
	fill();
	toast("Theme picture: " + b.title + ".");
});
$("theme-grid").addEventListener("click", async (e) => {
	const card = e.target.closest(".theme-card");
	if (!card) return;
	await J.applyTheme(card.dataset.theme);
	fill();
	toast(`Theme: ${card.querySelector("b").textContent}.`);
});

// ---------- YouTube front-end ----------
// The picker writes the address into ytFrontend; "Custom address" shows the address field.
const ytNorm = (u) => String(u || "").trim().replace(/\/+$/, "").toLowerCase();
let ytCustomPicked = false;
function paintYtPreset(url) {
	const v = ytNorm(url);
	const preset = !v ? "off" : v === ytNorm(J.DEFAULT_YT) ? "invidious" : v === ytNorm(J.SMARTTUBE_URL) ? "smarttube" : "custom";
	$("yt-preset").value = ytCustomPicked ? "custom" : preset;
	$("yt-custom").hidden = $("yt-preset").value !== "custom";
}
$("yt-preset").addEventListener("change", async () => {
	const v = $("yt-preset").value;
	ytCustomPicked = v === "custom";
	if (v !== "custom") await J.update({ ytFrontend: { invidious: J.DEFAULT_YT, smarttube: J.SMARTTUBE_URL, off: "" }[v] });
	fill();
	if (v === "custom") $("yt-custom").focus();
	toast("YouTube front-end: " + $("yt-preset").selectedOptions[0].textContent + ".");
});

// ---------- Background gallery ----------
const GALLERY_CATS = [["all", "All"], ["mountains", "Mountains"], ["forests", "Forests"], ["water", "Water"], ["land", "Deserts & fields"], ["cities", "Cities"], ["themes", "From themes"]];
// What picking a gallery picture saves as the background. (A function, since fill() runs before this.)
function galleryValue(p) {
	return p.builtin ? "builtin:" + p.builtin : J.galleryUrl(p.id);
}
let galleryCat = "all";
function renderGallery() {
	$("gallery-cats").innerHTML = GALLERY_CATS.map(([id, label]) => `<button type="button" data-cat="${id}" class="${id === galleryCat ? "on" : ""}">${label}</button>`).join("");
	$("gallery").innerHTML = J.BG_GALLERY.filter((p) => galleryCat === "all" || p.cat === galleryCat)
		.map((p) => `<button type="button" data-url="${galleryValue(p)}" title="${escapeHtml(p.name)}${p.author ? `. Photo by ${escapeHtml(p.author)} on Unsplash` : ""}">` +
			`<img loading="lazy" alt="" src="${p.builtin ? J.builtinBgUrl(galleryValue(p)) : J.galleryUrl(p.id, 320, 180)}" /><span>${escapeHtml(p.name)}</span></button>`)
		.join("");
	fill();
}
$("gallery-cats").addEventListener("click", (e) => {
	const b = e.target.closest("button");
	if (!b) return;
	galleryCat = b.dataset.cat;
	renderGallery();
});
$("gallery").addEventListener("click", async (e) => {
	const b = e.target.closest("button");
	if (!b) return;
	await J.update({ bgImage: b.dataset.url });
	fill();
	toast("Background: " + b.querySelector("span").textContent + ".");
});

// ---------- Background ----------

const base = new URL("../", location.href).href;
let pictureUrl = `${base}rain/background.webp`;
const BG_NAMES = Object.fromEntries([...document.querySelectorAll(".bg-mode")].map((b) => [b.dataset.mode, b.textContent.trim()]));
// The tiles, and the preview at the top of the page, show the picture and colours in use.
function paintColorPreview() {
	const s = J.settings;
	$("mode-color").style.background = s.bgGradient === false ? s.bgColor1 : `linear-gradient(160deg, ${s.bgColor1}, ${s.bgColor2})`;
	for (const id of ["mode-rain", "mode-image", "mode-snowglass", "mode-wind"]) $(id).style.backgroundImage = `url("${pictureUrl}")`;
	paintHero(s);
}
async function refreshPicture() {
	try {
		pictureUrl = (await J.backgroundImageUrl?.()) || pictureUrl;
	} catch {}
	paintColorPreview();
}

// ---------- Header: what's set right now ----------
function paintHero(s) {
	const hero = $("hero-preview"), tile = document.querySelector(`.bg-mode[data-mode="${s.background}"]`);
	hero.className = "hero-preview " + [...(tile?.classList || [])].filter((c) => c.startsWith("pv-")).join(" ");
	hero.style.background = "";
	if (J.usesPicture(s)) hero.style.background = `#1b2430 url("${pictureUrl}") center / cover`;
	else if (s.background === "color") hero.style.background = $("mode-color").style.background;
	else if (s.background === "none") hero.style.background = "var(--bg)";
	const theme = J.THEMES.find((t) => t.id === s.theme);
	const engine = document.querySelector(`[data-key="search"] option[value="${s.search}"]`)?.textContent.replace(/\s*\(.*\)$/, "") || s.search;
	const pill = (href, k, v) => `<a href="${href}" class="pill"><small>${k}</small>${escapeHtml(v)}</a>`;
	$("hero-now").innerHTML =
		pill("#appearance", "Theme", theme ? theme.name : "Custom") +
		pill("#background", "Background", BG_NAMES[s.background] || s.background) +
		pill("#general", "Search", engine) +
		`<span class="pill swatch" title="Accent colour"><i style="background:${escapeHtml(s.accent)}"></i></span>`;
}
$("hero-now").addEventListener("click", (e) => {
	const a = e.target.closest("a");
	if (!a) return;
	e.preventDefault();
	document.querySelector(a.getAttribute("href")).scrollIntoView({ behavior: "smooth" });
});
for (const b of document.querySelectorAll(".bg-mode")) {
	b.addEventListener("click", async () => {
		await J.update({ background: b.dataset.mode });
		fill();
	});
}
$("bg-upload").addEventListener("click", () => $("bg-file").click());
$("bg-file").addEventListener("change", async () => {
	const file = $("bg-file").files[0];
	$("bg-file").value = "";
	if (file) useBackground(file);
});
async function useBackground(file) {
	try {
		await J.setBackgroundFile(file);
	} catch (e) {
		return toast(e.message || "Couldn't save that picture.");
	}
	fill.pic = null;
	fill();
	toast("Background updated.");
}
$("bg-paste").addEventListener("click", () => JetPaste.button(useBackground, toast));
// Ctrl+V with a picture sets the background, or the tab icon while you point at (or are in) its row.
document.addEventListener("paste", (e) => {
	const file = JetPaste.fromEvent(e);
	if (!file) return;
	e.preventDefault();
	const row = $("cloak-icon-row");
	const onIcon = !row.hidden && (row.matches(":hover") || row.contains(document.activeElement) || document.activeElement?.dataset.key === "cloakIcon");
	(onIcon ? useCloakIcon : useBackground)(file);
});
$("bg-default").addEventListener("click", async () => {
	await J.clearBackgroundFile();
	fill.pic = null;
	fill();
});
$("bg-url-set").addEventListener("click", async () => {
	let url = $("bg-url").value.trim();
	if (!url) return;
	if (!/^https?:\/\//i.test(url)) url = "https://" + url;
	await J.update({ bgImage: url });
	fill();
	toast("Background updated.");
});

const GRADIENTS = [
	["#24344d", "#0f1218"], ["#3a1c71", "#d76d77"], ["#0f2027", "#2c5364"], ["#134e5e", "#71b280"],
	["#42275a", "#734b6d"], ["#141e30", "#243b55"], ["#000000", "#000000"], ["#1f1c2c", "#928dab"],
];
$("color-presets").innerHTML = GRADIENTS.map(([a, b]) =>
	`<button style="background:linear-gradient(160deg,${a},${b})" data-c1="${a}" data-c2="${b}" title="${a} → ${b}"></button>`).join("");
$("color-presets").addEventListener("click", async (e) => {
	const b = e.target.closest("button");
	if (!b) return;
	await J.update({ bgColor1: b.dataset.c1, bgColor2: b.dataset.c2 });
	fill();
	paintColorPreview();
});
for (const k of ["bgColor1", "bgColor2"]) document.querySelector(`[data-key="${k}"]`).addEventListener("input", paintColorPreview);

const ACCENTS = ["#8cc4ff", "#a78bfa", "#f472b6", "#fb923c", "#facc15", "#4ade80", "#2dd4bf", "#f87171"];
$("accent-presets").innerHTML = ACCENTS.map((c) => `<button style="background:${c}" data-c="${c}" title="${c}"></button>`).join("");
$("accent-presets").addEventListener("click", async (e) => {
	const b = e.target.closest("button");
	if (!b) return;
	await J.update({ accent: b.dataset.c });
	fill();
});

const MATRIX_COLORS = ["#39ff14", "#00e5ff", "#ff3ea5", "#ffb000", "#a78bfa", "#ff4040", "#ffffff"];
$("matrix-presets").innerHTML = MATRIX_COLORS.map((c) => `<button style="background:${c}" data-c="${c}" title="${c}"></button>`).join("");
$("matrix-presets").addEventListener("click", async (e) => {
	const b = e.target.closest("button");
	if (!b) return;
	await J.update({ matrixColor: b.dataset.c, matrixRainbow: false });
	fill();
});

const SNOW_COLORS = ["#ffffff", "#dff3ff", "#5ecdef", "#ffd6ec", "#fff1b8"];
$("snow-presets").innerHTML = SNOW_COLORS.map((c) => `<button style="background:${c}" data-c="${c}" title="${c}"></button>`).join("");
$("snow-presets").addEventListener("click", async (e) => {
	const b = e.target.closest("button");
	if (!b) return;
	await J.update({ snowColor: b.dataset.c });
	fill();
});

// ---------- Shortcuts editor ----------

function renderShortcuts() {
	const list = J.shortcuts;
	$("sc-list").innerHTML = list.length
		? list.map((s, i) => `<div class="item" data-i="${i}">
			<div class="grow" style="display:flex;gap:8px">
				<input type="text" data-f="name" value="${escapeHtml(s.name)}" maxlength="24" style="max-width:160px" />
				<input type="text" data-f="url" value="${escapeHtml(s.url)}" spellcheck="false" />
			</div>
			<div class="actions">
				<button data-a="up" title="Move up" ${i ? "" : "disabled"}>↑</button>
				<button data-a="down" title="Move down" ${i < list.length - 1 ? "" : "disabled"}>↓</button>
				<button data-a="del" class="danger" title="Remove">✕</button>
			</div></div>`).join("")
		: `<div class="empty">No shortcuts yet.</div>`;
}
$("sc-list").addEventListener("click", (e) => {
	const b = e.target.closest("button[data-a]");
	if (!b) return;
	const i = +b.closest(".item").dataset.i;
	const list = J.shortcuts;
	if (b.dataset.a === "del") list.splice(i, 1);
	else {
		const j = b.dataset.a === "up" ? i - 1 : i + 1;
		[list[i], list[j]] = [list[j], list[i]];
	}
	J.setShortcuts(list);
	renderShortcuts();
});
$("sc-list").addEventListener("change", (e) => {
	const input = e.target.closest("input[data-f]");
	if (!input) return;
	const i = +input.closest(".item").dataset.i;
	const list = J.shortcuts;
	let v = input.value.trim();
	if (!v) return renderShortcuts();
	if (input.dataset.f === "url" && !/^[a-z][a-z0-9+.-]*:\/\//i.test(v)) v = "https://" + v;
	list[i][input.dataset.f] = v;
	J.setShortcuts(list);
	renderShortcuts();
});
$("sc-add").addEventListener("click", () => {
	J.setShortcuts([...J.shortcuts, { name: "New", url: "https://example.com" }]);
	renderShortcuts();
	const inputs = $("sc-list").querySelectorAll("input[data-f=name]");
	inputs[inputs.length - 1]?.select();
});
$("sc-reset").addEventListener("click", () => {
	if (!confirm("Replace your shortcuts with the default ones?")) return;
	J.setShortcuts(J.defaultShortcuts());
	renderShortcuts();
});

// ---------- Speed / stats ----------

async function refreshStats() {
	const st = J.status();
	$("perf-stats").innerHTML = `
		<div class="stat"><div class="n">${st.cached}</div><div class="k">files loaded from saved copies this session</div></div>
		<div class="stat"><div class="n">${st.blocked}</div><div class="k">ads and trackers blocked this session</div></div>`;
	try {
		const info = await J.cacheInfo();
		$("cache-info").textContent = `${info.entries} files saved · about ${fmtBytes(info.usage)} used by [jetstream] on this device`;
	} catch {
		$("cache-info").textContent = "Unavailable in this browser.";
	}
	$("conn-now").textContent = st.wisp ? `Connected to ${st.wisp} using ${st.transport}.` : "Not connected yet.";
	$("about-stats").innerHTML = `
		<div class="stat"><div class="n">${escapeHtml(J.VERSION)}</div><div class="k">[jetstream]</div></div>
		<div class="stat"><div class="n">${escapeHtml(st.scramjet || "2.x")}</div><div class="k">Scramjet</div></div>
		<div class="stat"><div class="n">${st.lite ? "Lite" : "Full"}</div><div class="k">current performance mode</div></div>`;
}
$("block-count").textContent = J.status().blocklistSize;
$("lg-note").textContent = parent.LiquidGlass?.supported ? "" : " (not this browser, so it shows frosted glass instead)";
// The launcher bookmark: opens about:blank and loads Jetstream in a frame inside it, so the
// browser never records a visit to Jetstream's address. It runs in whatever site is open when
// it's clicked, so everything it needs (address, disguise) is written into it.
function launcherUrl() {
	const s = J.settings;
	const home = new URL("../", location.href).href;
	const code = `(()=>{var w=open("about:blank","_blank");if(!w){alert("Allow pop-ups for this site to open [jetstream].");return}
var first=w.document,t0=Date.now();try{w.location.replace("about:blank")}catch(e){}
(function go(){var d;try{d=w.document}catch(e){return}if((d===first||d.readyState!=="complete")&&Date.now()-t0<3000)return setTimeout(go,20);
d.title=${JSON.stringify(s.cloakTitle || "New Tab")};var l=d.createElement("link");l.rel="icon";l.href=${JSON.stringify(s.cloakIcon || "data:,")};d.head.appendChild(l);
var st=d.createElement("style");st.textContent="html,body{margin:0;height:100%;background:#0f1218;color-scheme:dark}";d.head.appendChild(st);
var f=d.createElement("iframe");f.src=${JSON.stringify(home)};f.allow="fullscreen; autoplay; clipboard-read; clipboard-write; encrypted-media; picture-in-picture; gamepad";f.setAttribute("allowfullscreen","");
f.style.cssText="position:fixed;inset:0;width:100%;height:100%;border:0";d.body.appendChild(f)})()})()`;
	return "javascript:" + encodeURIComponent(code.replace(/\n/g, ""));
}
$("launcher").href = launcherUrl();
$("launcher").addEventListener("click", (e) => {
	e.preventDefault();
	toast("Drag this button to your bookmarks bar, or use Copy.");
});
$("launcher-copy").addEventListener("click", async () => {
	try {
		await navigator.clipboard.writeText(launcherUrl());
		toast("Copied. Make a new bookmark and paste this as its URL.");
	} catch {
		toast("Couldn't copy. Drag the button to your bookmarks bar instead.");
	}
});
// Rebuilt just before it is dragged, so it carries the disguise picked most recently.
for (const ev of ["pointerenter", "focus", "dragstart"]) $("launcher").addEventListener(ev, () => ($("launcher").href = launcherUrl()));
$("lowend-note").textContent = J.LOW_END_DEVICE ? " (this device counts as one)" : "";
$("cache-clear").addEventListener("click", async () => {
	await J.clearCache();
	await refreshStats();
	toast("Saved files cleared.");
});

// ---------- Privacy ----------

$("open-history").addEventListener("click", (e) => {
	e.preventDefault();
	J.open("jetstream://history", { newTab: true });
});
$("history-clear").addEventListener("click", () => {
	if (!confirm("Delete all of your [jetstream] history?")) return;
	J.clearHistory();
	toast("History cleared.");
});
$("cookies-clear").addEventListener("click", async () => {
	if (!confirm("Sign out of every site you've used through [jetstream]?")) return;
	await J.clearCookies();
	toast("Cookies cleared.");
});

const CLOAKS = {
	classroom: { cloakTitle: "Home", cloakIcon: "https://ssl.gstatic.com/classroom/favicon.png" },
	drive: { cloakTitle: "My Drive - Google Drive", cloakIcon: "https://ssl.gstatic.com/images/branding/product/1x/drive_2020q4_32dp.png" },
	docs: { cloakTitle: "Google Docs", cloakIcon: "https://ssl.gstatic.com/docs/documents/images/kix-favicon7.ico" },
	slides: { cloakTitle: "Google Slides", cloakIcon: "https://ssl.gstatic.com/docs/presentations/images/favicon5.ico" },
	sheets: { cloakTitle: "Google Sheets", cloakIcon: "https://ssl.gstatic.com/docs/spreadsheets/favicon3.ico" },
	forms: { cloakTitle: "Google Forms", cloakIcon: "https://ssl.gstatic.com/docs/spreadsheets/forms/favicon_qp2.png" },
	gmail: { cloakTitle: "Inbox", cloakIcon: "https://ssl.gstatic.com/ui/v1/icons/mail/rfr/gmail.ico" },
	meet: { cloakTitle: "Google Meet", cloakIcon: "https://fonts.gstatic.com/s/i/productlogos/meet_2020q4/v1/web-96dp/logo_meet_2020q4_color_1x_web_96dp.png" },
	calendar: { cloakTitle: "Google Calendar", cloakIcon: "https://ssl.gstatic.com/calendar/images/dynamiclogo_2020q4/calendar_31_2x.png" },
	keep: { cloakTitle: "Google Keep", cloakIcon: "https://ssl.gstatic.com/images/branding/product/1x/keep_2020q4_48dp.png" },
	google: { cloakTitle: "Google", cloakIcon: "https://www.google.com/favicon.ico" },
	canvas: { cloakTitle: "Dashboard", cloakIcon: "https://www.instructure.com/favicon.ico" },
	schoology: { cloakTitle: "Home | Schoology", cloakIcon: "https://asset-cdn.schoology.com/sites/all/themes/schoology_theme/favicon.ico" },
	clever: { cloakTitle: "Clever | Portal", cloakIcon: "https://www.google.com/s2/favicons?domain=clever.com&sz=64" },
	khan: { cloakTitle: "Dashboard | Khan Academy", cloakIcon: "https://cdn.kastatic.org/images/favicon.ico" },
	ixl: { cloakTitle: "IXL | Learning", cloakIcon: "https://www.ixl.com/favicon.ico" },
	desmos: { cloakTitle: "Desmos | Graphing Calculator", cloakIcon: "https://www.desmos.com/assets/img/apps/graphing/favicon.ico" },
	quizlet: { cloakTitle: "Quizlet", cloakIcon: "https://www.google.com/s2/favicons?domain=quizlet.com&sz=64" },
	kahoot: { cloakTitle: "Kahoot!", cloakIcon: "https://kahoot.it/favicon.ico" },
	quizizz: { cloakTitle: "Quizizz", cloakIcon: "https://quizizz.com/favicon.ico" },
	blooket: { cloakTitle: "Blooket", cloakIcon: "https://www.google.com/s2/favicons?domain=blooket.com&sz=64" },
	gimkit: { cloakTitle: "Gimkit", cloakIcon: "https://www.google.com/s2/favicons?domain=gimkit.com&sz=64" },
	edpuzzle: { cloakTitle: "Edpuzzle", cloakIcon: "https://www.google.com/s2/favicons?domain=edpuzzle.com&sz=64" },
	commonlit: { cloakTitle: "CommonLit", cloakIcon: "https://www.commonlit.org/favicon.ico" },
	brainpop: { cloakTitle: "BrainPOP", cloakIcon: "https://www.brainpop.com/favicon.ico" },
	wikipedia: { cloakTitle: "Wikipedia", cloakIcon: "https://en.wikipedia.org/static/favicon/wikipedia.ico" },
};
function cloakPresetFor(s) {
	if (!s.cloakTitle && !s.cloakIcon) return "classroom"; // the disguise can't be off
	const hit = Object.entries(CLOAKS).find(([, c]) => c.cloakTitle === s.cloakTitle && c.cloakIcon === s.cloakIcon);
	return hit ? hit[0] : "custom";
}
$("cloak-preset").addEventListener("change", async () => {
	const v = $("cloak-preset").value;
	if (v === "custom") return refreshConditions(J.settings);
	await J.update(CLOAKS[v] || CLOAKS.classroom);
	fill();
});
// ---------- Tab icon from a colour or an uploaded picture ----------
// Both become a small PNG stored in the setting itself (a data: URL), so they work offline,
// inside the about:blank tab and in the launcher bookmark.
const ICON_SIZE = 64;
function iconCanvas() {
	const c = document.createElement("canvas");
	c.width = c.height = ICON_SIZE;
	return c;
}
function showCloakIcon(s) {
	const icon = s.cloakIcon || "";
	$("cloak-icon-preview").src = icon || "data:,";
	const own = icon.startsWith("data:");
	$("cloak-icon-source").textContent = own ? "Your own icon (a colour or picture), saved on this device." : "The icon the tab shows now.";
	// A long data: URL isn't useful to read; the preview shows it instead.
	const box = document.querySelector('[data-key="cloakIcon"]');
	if (own && document.activeElement !== box) {
		box.value = "";
		box.placeholder = "Using your own icon (paste a link to change)";
	} else box.placeholder = "Icon URL";
}
async function saveCloakIcon(dataUrl, msg) {
	await J.update({ cloakIcon: dataUrl });
	fill();
	toast(msg);
}
let colorTimer = 0;
function colorIcon(color, shine) {
	const c = iconCanvas();
	const g = c.getContext("2d");
	// A rounded square in the colour, with a soft highlight so it reads as an app icon.
	g.beginPath();
	g.roundRect(2, 2, ICON_SIZE - 4, ICON_SIZE - 4, 14);
	g.fillStyle = color;
	g.fill();
	if (shine) {
		const light = g.createLinearGradient(0, 0, 0, ICON_SIZE);
		light.addColorStop(0, "rgba(255,255,255,0.28)");
		light.addColorStop(0.55, "rgba(255,255,255,0)");
		g.fillStyle = light;
		g.fill();
	}
	return c.toDataURL("image/png");
}
$("cloak-color").addEventListener("input", () => {
	const color = $("cloak-color").value;
	const url = colorIcon(color, J.settings.iconShine !== false);
	$("cloak-icon-preview").src = url;
	// The picker fires constantly while dragging; save once it settles.
	clearTimeout(colorTimer);
	colorTimer = setTimeout(async () => {
		await J.update({ cloakIconColor: color });
		saveCloakIcon(url, "Tab icon set to that colour.");
	}, 250);
});
// Turning the shine on or off redraws a colour icon straight away.
document.querySelector('[data-key="iconShine"]').addEventListener("change", async (e) => {
	const s = J.settings;
	if (!s.cloakIconColor || !String(s.cloakIcon).startsWith("data:")) return;
	await J.update({ cloakIcon: colorIcon(s.cloakIconColor, e.target.checked) });
	fill();
});
$("cloak-upload").addEventListener("click", () => $("cloak-file").click());
$("cloak-file").addEventListener("change", async () => {
	const file = $("cloak-file").files[0];
	$("cloak-file").value = "";
	if (file) useCloakIcon(file);
});
$("cloak-paste").addEventListener("click", () => JetPaste.button(useCloakIcon, toast));
async function useCloakIcon(file) {
	if (!file.type.startsWith("image/")) return toast("That isn't a picture.");
	try {
		const bmp = await createImageBitmap(file);
		const c = iconCanvas();
		const g = c.getContext("2d");
		g.imageSmoothingQuality = "high";
		// Fit the whole picture inside the square, centred.
		const k = Math.min(ICON_SIZE / bmp.width, ICON_SIZE / bmp.height);
		const w = bmp.width * k, h = bmp.height * k;
		g.drawImage(bmp, (ICON_SIZE - w) / 2, (ICON_SIZE - h) / 2, w, h);
		bmp.close?.();
		await J.update({ cloakIconColor: "" });
		await saveCloakIcon(c.toDataURL("image/png"), "Tab icon set to your picture.");
	} catch {
		toast("Couldn't read that picture. Try a PNG or JPEG.");
	}
}

$("open-blank").addEventListener("click", () => {
	if (!J.openCloaked()) toast("Pop-up blocked. Allow pop-ups for this site and try again.");
});

// Panic key: click the button, then press the key (or combination) to use.
let recording = false;
$("panic-record").addEventListener("click", () => {
	recording = true;
	$("panic-record").textContent = "Press a key…";
});
window.addEventListener("keydown", async (e) => {
	if (!recording) return;
	if (["Control", "Alt", "Shift", "Meta"].includes(e.key)) return;
	e.preventDefault();
	e.stopImmediatePropagation();
	recording = false;
	if (e.key === "Escape") return fill();
	await J.update({ panicKey: J.comboOf(e) });
	fill();
	toast(`Panic key set to ${J.settings.panicKey}.`);
}, true);
$("panic-clear").addEventListener("click", async () => {
	recording = false;
	await J.update({ panicKey: "" });
	fill();
});

// ---------- Connection ----------

$("test-servers").addEventListener("click", async () => {
	$("test-servers").disabled = true;
	$("server-results").innerHTML = `<div class="empty">Testing…</div>`;
	const results = await J.testServers();
	const st = J.status();
	$("server-results").innerHTML = results.map((r) => `<div class="item">
		<div class="grow"><span>${escapeHtml(r.url)}${r.url === st.wisp ? " <span class='sub'>(in use)</span>" : ""}</span></div>
		<span class="${r.ms == null ? "bad" : "ok"}">${r.ms == null ? "No answer" : r.ms + " ms"}</span>
		${r.url === J.settings.wisp ? "" : `<button data-use="${escapeHtml(r.url)}" ${r.ms == null ? "disabled" : ""}>Use</button>`}
	</div>`).join("");
	$("test-servers").disabled = false;
});
$("server-results").addEventListener("click", async (e) => {
	const b = e.target.closest("button[data-use]");
	if (!b) return;
	await J.update({ wisp: b.dataset.use });
	fill();
	toast("Switched server.");
	$("test-servers").click();
});

// ---------- Backup ----------

$("export").addEventListener("click", () => {
	const blob = new Blob([JSON.stringify(J.exportData(), null, 2)], { type: "application/json" });
	const a = document.createElement("a");
	a.href = URL.createObjectURL(blob);
	a.download = "jetstream-settings.json";
	a.click();
	setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$("import").addEventListener("click", () => $("import-file").click());
$("import-file").addEventListener("change", async () => {
	const file = $("import-file").files[0];
	if (!file) return;
	try {
		await J.importData(JSON.parse(await file.text()));
		fill();
		renderShortcuts();
		toast("Settings imported.");
	} catch (e) {
		toast(e.message || "That file couldn't be read.");
	}
	$("import-file").value = "";
});
$("reset").addEventListener("click", async () => {
	if (!confirm("Reset every setting to its default?")) return;
	await J.reset();
	fill();
	toast("Settings reset.");
});

// ---------- Navigation & search ----------

const links = [...document.querySelectorAll("nav.side a")];
const sections = links.map((a) => document.querySelector(a.getAttribute("href")));
function markActive() {
	let current = sections[0];
	for (const s of sections) if (s.getBoundingClientRect().top < 120) current = s;
	links.forEach((a, i) => a.classList.toggle("active", sections[i] === current));
}
addEventListener("scroll", markActive, { passive: true });
links.forEach((a) =>
	a.addEventListener("click", (e) => {
		e.preventDefault();
		document.querySelector(a.getAttribute("href")).scrollIntoView({ behavior: "smooth" });
	}),
);

$("search").addEventListener("input", () => {
	const q = $("search").value.trim().toLowerCase();
	for (const sec of sections) {
		let any = false;
		for (const row of sec.querySelectorAll(".setting")) {
			const match = !q || row.textContent.toLowerCase().includes(q);
			row.classList.toggle("hidden-by-search", !match);
			any ||= match;
		}
		sec.hidden = !!q && !any && !sec.querySelector("h2").textContent.toLowerCase().includes(q);
	}
	// Sub-headings only make sense with the whole section showing.
	for (const h of document.querySelectorAll("h3.sub")) h.hidden = !!q;
	$("no-results").hidden = !q || sections.some((sec) => !sec.hidden);
	refreshConditions(J.settings);
});

// ---------- Start ----------

$("side-foot").textContent = "[jetstream] " + J.VERSION;

renderGallery(); // also fills in every setting
paintColorPreview();
renderShortcuts();
refreshStats();
markActive();
setInterval(() => document.hidden || refreshStats(), 3000);
// Keep in sync if settings change elsewhere (e.g. the ☆ button or another tab).
addEventListener("focus", () => {
	fill();
	renderShortcuts();
});
