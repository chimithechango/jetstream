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
		const tint = "rgba(22, 28, 40, 0.5)";
		// The sidebar bends what's behind it; cards (there are many, and they scroll) get the rim
		// and frost only, which costs nothing per frame.
		for (const el of document.querySelectorAll("nav.side")) LG.attach(el, { bezel: 18, thickness: 46, blur: 0.5, specular: 0.45, tint });
		for (const el of document.querySelectorAll("section.card")) LG.attach(el, { bezel: 16, refract: false, specular: 0.4, tint });
		for (const el of document.querySelectorAll(".toast")) LG.attach(el, { bezel: 14, refract: false, specular: 0.5, tint: "rgba(28, 35, 48, 0.75)" });
	}
	if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", attachGlass);
	else attachGlass();
	window.JetPages = { attachGlass };
})();
