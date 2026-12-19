// Fonts: the list in Settings → Fonts, and the fonts some themes use. Google Fonts are loaded
// only when chosen. Shared by the main window and the built-in pages (window.JetFonts).
"use strict";

(() => {
	const SANS = "system-ui, -apple-system, \"Segoe UI\", sans-serif";
	const MONO = "ui-monospace, \"Cascadia Mono\", Consolas, monospace";
	const SERIF = "Georgia, \"Times New Roman\", serif";

	// id, name, group, CSS stack, Google Fonts family spec (null = installed on the device)
	const FONTS = [
		["system", "System", "Clean", SANS, null],
		["inter", "Inter", "Clean", `"Inter", ${SANS}`, "Inter:wght@400..800"],
		["geist", "Geist", "Clean", `"Geist", ${SANS}`, "Geist:wght@400..800"],
		["dm-sans", "DM Sans", "Clean", `"DM Sans", ${SANS}`, "DM+Sans:wght@400..800"],
		["outfit", "Outfit", "Clean", `"Outfit", ${SANS}`, "Outfit:wght@400..800"],
		["manrope", "Manrope", "Clean", `"Manrope", ${SANS}`, "Manrope:wght@400..800"],
		["poppins", "Poppins", "Clean", `"Poppins", ${SANS}`, "Poppins:wght@400;500;600;700"],
		["space-grotesk", "Space Grotesk", "Character", `"Space Grotesk", ${SANS}`, "Space+Grotesk:wght@400..700"],
		["bricolage", "Bricolage", "Character", `"Bricolage Grotesque", ${SANS}`, "Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,400..800"],
		["lexend", "Lexend", "Character", `"Lexend", ${SANS}`, "Lexend:wght@400..800"],
		["rubik", "Rubik", "Character", `"Rubik", ${SANS}`, "Rubik:wght@400..800"],
		["nunito", "Nunito", "Friendly", `"Nunito", ${SANS}`, "Nunito:wght@400..800"],
		["quicksand", "Quicksand", "Friendly", `"Quicksand", ${SANS}`, "Quicksand:wght@400..700"],
		["fredoka", "Fredoka", "Friendly", `"Fredoka", ${SANS}`, "Fredoka:wght@400..700"],
		["comic-neue", "Comic Neue", "Friendly", `"Comic Neue", ${SANS}`, "Comic+Neue:wght@400;700"],
		["caveat", "Caveat", "Friendly", `"Caveat", cursive`, "Caveat:wght@400..700"],
		["fraunces", "Fraunces", "Serif", `"Fraunces", ${SERIF}`, "Fraunces:opsz,wght@9..144,400..800"],
		["playfair", "Playfair", "Serif", `"Playfair Display", ${SERIF}`, "Playfair+Display:wght@400..800"],
		["lora", "Lora", "Serif", `"Lora", ${SERIF}`, "Lora:wght@400..700"],
		["jetbrains", "JetBrains Mono", "Code", `"JetBrains Mono", ${MONO}`, "JetBrains+Mono:wght@400..800"],
		["space-mono", "Space Mono", "Code", `"Space Mono", ${MONO}`, "Space+Mono:wght@400;700"],
		["ibm-plex-mono", "IBM Plex Mono", "Code", `"IBM Plex Mono", ${MONO}`, "IBM+Plex+Mono:wght@400;500;600;700"],
		["vt323", "VT323", "Retro", `"VT323", ${MONO}`, "VT323"],
		["silkscreen", "Silkscreen", "Retro", `"Silkscreen", ${MONO}`, "Silkscreen:wght@400;700"],
		["press-start", "Press Start 2P", "Retro", `"Press Start 2P", ${MONO}`, "Press+Start+2P"],
		["orbitron", "Orbitron", "Retro", `"Orbitron", ${SANS}`, "Orbitron:wght@400..900"],
		["audiowide", "Audiowide", "Retro", `"Audiowide", ${SANS}`, "Audiowide"],
	].map(([id, name, group, stack, google]) => ({ id, name, group, stack, google }));

	// Google fonts the themes in themes.css / pages.css use.
	const THEME_FONTS = {
		pixel: ["Silkscreen:wght@400;700"],
		gameboy: ["Silkscreen:wght@400;700"],
		arcade: ["Orbitron:wght@400..900", "Press+Start+2P"],
		amber: ["VT323"],
		noir: ["Playfair+Display:wght@400..800"],
		neotokyo: ["JetBrains+Mono:wght@400..800"],
		dune: ["Fraunces:opsz,wght@9..144,400..800"],
		starchart: ["Space+Grotesk:wght@400..700"],
		bubblegum: ["Nunito:wght@400..800"],
		candy: ["Fredoka:wght@400..700"],
		glitch: ["Space+Mono:wght@400;700"],
		mono: ["Inter:wght@400..800"],
		hitman: ["Inter+Tight:wght@400..800"],
		cyberpunk: ["Rajdhani:wght@400;500;600;700"],
		doom: ["Chakra+Petch:wght@400;500;600;700"],
		minecraft: ["Pixelify+Sans:wght@400..700"],
		mw4: ["Saira:wdth,wght@50..125,400..900"],
		deathstranding: ["Hind:wght@300;400;500;600;700", "DM+Mono:wght@300;400", "Montserrat:wght@300..600"],
		rdr2: ["Zilla+Slab:wght@400;500;600;700"],
		borderlands: ["Sofia+Sans+Condensed:wght@400..900", "Anton"],
		boneworks: ["Barlow+Semi+Condensed:wght@400;500;600;700", "Outfit:wght@300..700"],
		portal: ["Archivo:wdth,wght@75..125,400..800"],
		halflife: ["Barlow:wght@400;500;600;700;800", "Gidole"],
		gta6: ["Jost:wght@400..800", "Passion+One:wght@400;700;900"],
		firstlight: ["Rajdhani:wght@400;500;600;700", "Arya:wght@400;700", "Barlow+Semi+Condensed:ital,wght@1,600"],
		steampunk: ["Lora:wght@400..700"],
		aurora: ["Outfit:wght@400..800"],
	};

	const byId = (id) => FONTS.find((f) => f.id === id);
	// A custom Google font: just a family name, letters, digits and spaces.
	const cleanName = (n) => (/^[A-Za-z0-9 ]{1,40}$/.test(String(n || "").trim()) ? String(n).trim().replace(/\s+/g, " ") : "");

	// The font stack and Google spec for a setting value ("theme" = leave it to the theme).
	function resolve(id, custom) {
		if (id === "custom") {
			const name = cleanName(custom);
			return name ? { stack: `"${name}", ${SANS}`, google: name.replace(/ /g, "+") } : null;
		}
		const f = byId(id);
		return f && f.id !== "theme" ? f : null;
	}

	function linkFor(doc, id, specs) {
		let link = doc.getElementById(id);
		if (!specs.length) return void link?.remove();
		const href = "https://fonts.googleapis.com/css2?" + specs.map((s) => "family=" + s).join("&") + "&display=swap";
		if (!link) {
			link = doc.createElement("link");
			link.id = id;
			link.rel = "stylesheet";
			doc.head.appendChild(link);
		}
		if (link.getAttribute("href") !== href) link.href = href;
	}

	// Apply the font settings to a document: html.uf + --ufont for the interface, html.cf + --cfont
	// for the clock, html.fs + --fscale for text size.
	function apply(doc, st) {
		const root = doc.documentElement;
		const ui = resolve(st.font, st.customFont);
		const clock = resolve(st.clockFont, st.customFont);
		root.classList.toggle("uf", !!ui);
		root.classList.toggle("cf", !!clock);
		if (ui) root.style.setProperty("--ufont", ui.stack);
		else root.style.removeProperty("--ufont");
		if (clock) root.style.setProperty("--cfont", clock.stack);
		else root.style.removeProperty("--cfont");
		const scale = Math.min(125, Math.max(85, +st.fontScale || 100));
		root.classList.toggle("fs", scale !== 100);
		root.style.setProperty("--fscale", scale / 100);
		// A custom name goes in its own request, so a misspelt one can't stop the others loading.
		const isCustom = (f) => f && !f.id;
		const specs = new Set([ui, clock].filter((f) => f && !isCustom(f)).map((f) => f.google).filter(Boolean).concat(THEME_FONTS[st.theme] || []));
		linkFor(doc, "jet-fonts", [...specs]);
		linkFor(doc, "jet-fonts-custom", [...new Set([ui, clock].filter(isCustom).map((f) => f.google))]);
	}

	// Every listed Google font at once, for the previews in Settings.
	function loadAll(doc) {
		linkFor(doc, "jet-fonts-all", FONTS.map((f) => f.google).filter(Boolean));
	}

	window.JetFonts = { FONTS, THEME_FONTS, apply, loadAll, cleanName };
})();
