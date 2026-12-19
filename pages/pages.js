// Shared by Jetstream's built-in pages (settings, history, games): the accent colour and liquid
// glass on the sidebar, cards and toast, following Jetstream's own "Liquid glass" and
// "Glass panels" settings (and Lite mode, which turns the effect off).
"use strict";

(() => {
	let J = null;
	try {
		J = parent.Jetstream || null;
	} catch {}
	const s = J?.settings || {};
	const root = document.documentElement;
	if (s.accent) root.style.setProperty("--accent", s.accent);
	if (s.pageGlow === false) root.classList.add("no-glow");
	if (s.glass === false || parent.document?.documentElement.classList.contains("lite")) root.classList.add("no-glass");

	function attachGlass() {
		const LG = window.LiquidGlass;
		if (!LG || s.liquidGlass === false || root.classList.contains("no-glass")) return;
		LG.setEnabled(true);
		root.classList.add("lg-on");
		const tint = "rgba(22, 28, 40, 0.5)";
		// The sidebar bends what's behind it; cards (there are many, and they scroll) get the rim
		// and frost only, which costs nothing per frame.
		for (const el of document.querySelectorAll("nav.side")) LG.attach(el, { bezel: 18, thickness: 46, blur: 0.5, specular: 0.45, tint });
		for (const el of document.querySelectorAll("section.card")) LG.attach(el, { bezel: 16, refract: false, specular: 0.4, tint });
		for (const el of document.querySelectorAll(".toast")) LG.attach(el, { bezel: 14, refract: false, specular: 0.5, tint: "rgba(28, 35, 48, 0.75)" });
	}
	if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", attachGlass);
	else attachGlass();

	// Follow Jetstream's theme (colours in pages.css). Jetstream calls this again when it changes.
	function applyTheme(st) {
		const t = J?.themeById(st.theme);
		if (t && t.id !== "jetstream") root.dataset.theme = t.custom ? "custom" : t.id;
		else delete root.dataset.theme;
		// Your own themes: the styles Jetstream put together (lib/theme-mix.js).
		let mix = document.getElementById("mix-css");
		if (!t?.custom) mix?.remove();
		else {
			if (!mix) {
				mix = document.createElement("style");
				mix.id = "mix-css";
				document.head.appendChild(mix);
			}
			if (mix.textContent !== J.mixCss()) mix.textContent = J.mixCss();
		}
		root.dataset.tone = t?.tone || "dark";
		if (st.accent) root.style.setProperty("--accent", st.accent);
		root.classList.toggle("no-glow", st.pageGlow === false);
		root.classList.toggle("lc", st.lowercase !== false);
		try {
			parent.JetFonts?.apply(document, st);
		} catch {}
		// Themes without liquid glass get plain panels here too.
		if (window.LiquidGlass && root.classList.contains("lg-on")) window.LiquidGlass.setEnabled(st.liquidGlass !== false);
	}
	applyTheme(s);
	window.JetPages = { attachGlass, applyTheme };
})();
