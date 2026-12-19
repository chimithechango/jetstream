// Themes made in the playground (jetstream://themes): takes the parts you picked from different
// themes and builds one stylesheet for <html data-theme="custom">.
//
// The themes stay where they are, in themes.css and pages/pages.css. Their rules are read from
// there and each is sorted into a part by what it styles, so a new theme works here by itself.
"use strict";

(() => {
	// What you can pick separately. "accent" and "greeting" have no rules of their own.
	const PARTS = [
		{ id: "background", name: "Background", desc: "The picture, colours or animation behind everything" },
		{ id: "colors", name: "Colours", desc: "Panels, text and lines" },
		{ id: "accent", name: "Accent", desc: "The highlight colour for buttons and active tabs" },
		{ id: "clock", name: "Clock & titles", desc: "The big clock's lettering and effects" },
		{ id: "text", name: "Text", desc: "The font for everything else" },
		{ id: "shape", name: "Shapes & glass", desc: "Corners, borders, shadows and glass" },
		{ id: "tabs", name: "Tabs & toolbar", desc: "How tabs and the address bar look" },
		{ id: "search", name: "Search & buttons", desc: "The search box and main buttons" },
		{ id: "greeting", name: "Greetings", desc: "The line under the clock" },
	];
	const VARS = {
		colors: ["--bg", "--chrome", "--tabstrip", "--toolbar", "--panel", "--panel-2", "--dialog", "--line", "--line-strong", "--text", "--muted", "--glass", "--glass-2", "--danger", "color-scheme"],
		shape: ["--radius", "--shadow"],
		text: ["--font", "font-synthesis"],
	};
	const STANDARD = new Set([...Object.values(VARS).flat(), "--accent"]);
	const ORDER = ["shape", "colors", "background", "text", "tabs", "search", "clock"];
	const ROOT = 'html[data-theme="custom"]';

	// ---------- Reading the stylesheets ----------

	// Splits at a character, except inside quotes and brackets.
	function split(s, ch) {
		const out = [];
		let depth = 0, quote = "", from = 0;
		for (let i = 0; i < s.length; i++) {
			const c = s[i];
			if (quote) quote = c === quote && s[i - 1] !== "\\" ? "" : quote;
			else if (c === '"' || c === "'") quote = c;
			else if (c === "(" || c === "[") depth++;
			else if (c === ")" || c === "]") depth--;
			else if (c === ch && !depth) out.push(s.slice(from, i)), (from = i + 1);
		}
		out.push(s.slice(from));
		return out.map((x) => x.trim()).filter(Boolean);
	}
	// [{ head, body }] for each block at the top level of the text.
	function blocks(s) {
		const out = [];
		let depth = 0, quote = "", from = 0, open = 0;
		for (let i = 0; i < s.length; i++) {
			const c = s[i];
			if (quote) quote = c === quote && s[i - 1] !== "\\" ? "" : quote;
			else if (c === '"' || c === "'") quote = c;
			else if (c === "{" && !depth++) open = i;
			else if (c === "}" && !--depth) out.push({ head: s.slice(from, open).trim(), body: s.slice(open + 1, i) }), (from = i + 1);
		}
		return out;
	}
	const declarations = (body) => split(body, ";").map((d) => [d.slice(0, d.indexOf(":")).trim(), d.slice(d.indexOf(":") + 1).trim()]);

	// Which part a rule belongs to. rest: the selector after "html[…]".
	function partOf(rest, decls) {
		if (!rest) return "root";
		if (/^::|#bg|#rain|#home::before/.test(rest)) return "background";
		if (/body::before/.test(rest) || (rest === " body" && decls.some(([p]) => p === "background"))) return "colors";
		if (/#clock-time|^ h1/.test(rest)) return "clock";
		if (/^ \.tab\.active/.test(rest)) return "tabs";
		if (decls.every(([p]) => /^border/.test(p)) || (/:is\(/.test(rest) && /#chrome|\.sc \.ico/.test(rest))) return "shape";
		if (/\.go\b|\.primary|#home-form|\.btn-like/.test(rest)) return "search";
		if (decls.every(([p, v]) => /^var\(--text\)/.test(v) || p === "text-shadow")) return "colors";
		if (/^ body|#clock\b|\.hero|#greeting|\.lead|\.name|\.sc-edit|\.home-|\.brand-name|\.chip|\.link/.test(rest)) return "text";
		if (/\.tab\b|#tabstrip|#tab-new|#chrome|\.icon-btn|#bar-form|\.island|\.brand/.test(rest)) return "tabs";
		return "shape";
	}

	const parsed = new Map();
	// { theme: { vars: Map, rules: [{ part, head, rest, decls, media }] } }, plus the drawn fonts.
	function read(text) {
		if (parsed.has(text)) return parsed.get(text);
		const themes = {}, faces = [];
		const walk = (css, media) => {
			for (const { head, body } of blocks(css)) {
				if (head.startsWith("@font-face")) faces.push(body.trim());
				else if (head.startsWith("@media")) walk(body, head);
				if (head.startsWith("@")) continue;
				for (const sel of split(head, ",")) {
					const html = sel.match(/^html((?:\[[^\]]*\]|:(?:is|not)\([^)]*\)|\.[\w-]+)*)/);
					const ids = html && [...html[1].matchAll(/data-theme="([\w-]+)"/g)].map((m) => m[1]);
					if (!ids?.length) continue;
					const rest = sel.slice(html[0].length);
					const decls = declarations(body);
					const prefix = html[0].replace(/:is\([^)]*\)|\[data-theme="[^"]*"\]/, '[data-theme="custom"]');
					for (const id of ids) {
						const t = (themes[id] ||= { vars: new Map(), rules: [] });
						const part = partOf(rest, decls);
						if (part === "root") for (const [p, v] of decls) t.vars.set(p, v);
						else t.rules.push({ part, head: prefix, rest, decls, media });
					}
				}
			}
		};
		walk(text.replace(/\/\*[\s\S]*?\*\//g, ""), "");
		const result = { themes, faces };
		parsed.set(text, result);
		return result;
	}

	// ---------- Colours ----------
	const isHex = (c) => /^#[0-9a-f]{6}$/i.test(c || "");
	const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
	const light = (hex) => rgb(hex).reduce((sum, v, i) => sum + v * [0.299, 0.587, 0.114][i], 0) > 150;
	const alpha = (hex, a) => `rgba(${rgb(hex).join(", ")}, ${a})`;
	// Your own panel and text colours, with the shades that go with them.
	function ownColors({ panel, text }) {
		const v = {};
		if (isHex(panel)) {
			const to = light(panel) ? "#fff" : "#000";
			Object.assign(v, {
				"--panel": panel, "--toolbar": panel, "--tabstrip": `color-mix(in srgb, ${panel} 82%, ${to})`, "--dialog": panel,
				"--bg": `color-mix(in srgb, ${panel} 62%, ${to})`, "--chrome": alpha(panel, 0.82), "--glass": alpha(panel, 0.62),
				"--panel-2": `color-mix(in srgb, ${panel} 90%, ${light(panel) ? "#000" : "#fff"})`,
			});
		}
		if (isHex(text)) {
			Object.assign(v, {
				"--text": text, "--muted": `color-mix(in srgb, ${text} 70%, ${isHex(panel) ? panel : "transparent"})`,
				"--line": alpha(text, 0.15), "--line-strong": alpha(text, 0.32), "--glass-2": alpha(text, 0.06),
			});
		}
		return v;
	}

	// ---------- Putting a theme together ----------

	// A theme's private variables (--ink, --gold…) get its name, so two themes' can't clash.
	function renamer(id, t) {
		const own = [...t.vars.keys()].filter((k) => k.startsWith("--") && !STANDARD.has(k));
		return { own, fix: (s) => own.reduce((x, k) => x.replace(new RegExp(k + "(?![\\w-])", "g"), `--${id}-${k.slice(2)}`), s) };
	}
	const opaque = (v) => /#[0-9a-f]{3}/i.test(v) || (/rgba?\(/.test(v) && !/,\s*0?\.[0-4]\d*\)/.test(v));
	const css = (sel, decls, media) => {
		const rule = `${sel} { ${decls.map(([p, v]) => `${p}: ${v};`).join(" ")} }`;
		return media ? `${media} { ${rule} }` : rule;
	};

	// mix: { parts: { part: theme id }, colors: { accent, panel, text } }
	// info: { light: light colours?, darkBg: dark background?, accent: "#hex" }
	function build(text, mix, info, page) {
		const { themes } = read(text);
		const pick = mix.parts;
		const own = ownColors(mix.colors || {});
		const root = [];
		for (const [part, names] of Object.entries(VARS)) {
			const vars = themes[pick[part]]?.vars;
			for (const n of names) if (vars?.has(n) && !(n in own)) root.push([n, vars.get(n)]);
		}
		root.push(...Object.entries(own));
		const out = [];
		for (const id of new Set(ORDER.map((p) => pick[p]))) {
			const t = themes[id];
			if (!t) continue;
			const { own: names, fix } = renamer(id, t);
			for (const k of names) root.push([fix(k), fix(t.vars.get(k))]);
		}
		let primaryFilled = false;
		for (const part of ORDER) {
			const id = pick[part], t = themes[id];
			if (!t) continue;
			const { fix } = renamer(id, t);
			const sameColors = id === pick.colors && !Object.keys(own).length;
			const banner = t.rules.some((r) => r.rest.startsWith(" h1::") || (r.rest === " h1" && r.decls.some(([p]) => p.includes("background-clip"))));
			for (const r of t.rules) {
				if (r.part !== part) continue;
				// Your own panel colour replaces the pages' backdrop too.
				if (part === "colors" && own["--panel"] && r.rest.startsWith(" body")) continue;
				let decls = r.decls.map(([p, v]) => [fix(p), fix(v)]);
				if (part === "clock") {
					// The clock keeps its own theme's font, whatever the text uses.
					decls = decls.map(([p, v]) => [p, v.replace(/var\(--font\)/g, t.vars.get("--font") || "system-ui")]);
					// Page titles sit on the panels' colours, so they take the text colour from there.
					if (page && !sameColors && !banner) decls = decls.filter(([p]) => p !== "color" && !(info.light && p === "text-shadow"));
				} else if (!sameColors && part !== "background" && !decls.some(([p]) => p === "color") && t.vars.has("--text")) {
					// Something with its own fill keeps the text colour that was meant for it.
					if (decls.some(([p, v]) => /^background(-color)?$/.test(p) && opaque(v))) {
						for (const [p, v] of [["color", "--text"], ["--text", "--text"], ["--muted", "--muted"]]) if (t.vars.has(v)) decls.push([p, t.vars.get(v)]);
					}
				}
				if (part === "search" && /\.go\b|\.primary/.test(r.rest) && decls.some(([p]) => p === "background")) primaryFilled = true;
				if (decls.length) out.push(css(r.head + r.rest, decls, r.media));
			}
		}
		// Buttons filled with the accent need readable text on it.
		if (!primaryFilled && (pick.accent !== pick.search || isHex(mix.colors?.accent))) {
			out.push(css(`${ROOT} :is(.search .go, button.primary, a.btn-like)`, [["color", light(info.accent) ? "#101214" : "#ffffff"]]));
		}
		if (!page) {
			// The start page's text has to suit the background, which may not be the one the colours were made for.
			if (info.light && info.darkBg) {
				out.push(
					css(`${ROOT} #home`, [["--text", "#eef3f8"], ["--panel", "#141a24"], ["--muted", "#a7b2c2"], ["--line", "rgba(255, 255, 255, 0.14)"], ["--line-strong", "rgba(255, 255, 255, 0.28)"], ["color", "var(--text)"]]),
					css(`${ROOT} #home .search`, [["background", "rgba(10, 14, 22, 0.6)"]]),
					css(`${ROOT} #home-input::placeholder`, [["color", "rgba(255, 255, 255, 0.75)"]]),
					css(`${ROOT} #home :is(.hero, .sc .name, .sc-edit, .home-footer)`, [["text-shadow", "0 1px 8px rgba(0, 0, 0, 0.6)"]]),
					css(`${ROOT} :is(.recent-item, .cz-open)`, [["background", "rgba(10, 14, 22, 0.5)"]]),
				);
			} else if (!info.light && !info.darkBg) {
				out.push(css(`${ROOT} #home::before`, [["background", "rgba(0, 0, 0, 0.42)"]]));
			}
		}
		return [css(ROOT, root), ...out].join("\n");
	}

	// The rules for both the main window and the built-in pages.
	const compile = (sheets, mix, info) => ({ main: build(sheets.main, mix, info, false), pages: build(sheets.pages, mix, info, true) });

	// Themes that do something of their own with a part (the rest look like the default there).
	function themesWith(sheets, part) {
		const { themes } = read(sheets.main);
		return Object.keys(themes).filter((id) => themes[id].rules.some((r) => r.part === part) || (VARS[part] || []).some((v) => themes[id].vars.has(v)));
	}

	// A theme's clock, for showing it small: the rules of #clock-time given to another selector.
	function clockSample(sheets, id, selector, base) {
		const t = read(sheets.main).themes[id];
		if (!t) return "";
		const { own, fix } = renamer(id, t);
		const there = (v) => v.replace(/url\("(?!data:)/g, `url("${base}`);
		const vars = [...own.map((k) => [fix(k), there(fix(t.vars.get(k)))]), ["color", t.vars.get("--text") || "#fff"]];
		const out = [css(selector, vars)];
		for (const r of t.rules) {
			if (r.media || !r.rest.startsWith(" #clock-time")) continue;
			const decls = r.decls.map(([p, v]) => [fix(p), there(fix(v)).replace(/var\(--font\)/g, t.vars.get("--font") || "system-ui").replace(/var\(--text\)/g, t.vars.get("--text") || "#fff")]);
			out.push(css(selector + r.rest.slice(12), decls.filter(([p]) => p !== "animation")));
		}
		return out.join("\n");
	}
	const fontFaces = (sheets, base) => read(sheets.main).faces.map((f) => `@font-face { ${f.replace(/url\("/g, `url("${base}`)} }`).join("\n");

	// Single values, for the small samples in the playground.
	const variable = (sheets, id, name) => read(sheets.main).themes[id]?.vars.get(name) || "";
	const LOOK = { box: /#chrome/, tab: /^ \.tab\.active$/, go: /\.search \.go\b/, form: /#home-form/ };
	function look(sheets, id, which) {
		const t = read(sheets.main).themes[id];
		const out = {};
		for (const r of t?.rules || []) {
			if (r.media || !LOOK[which].test(r.rest) || /:hover|:active/.test(r.rest)) continue;
			for (const [p, v] of r.decls) {
				if (!/^(background|color|border|box-shadow)/.test(p)) continue;
				out[p] = v.replace(/\s*!important/, "").replace(/var\((--[\w-]+)\)/g, (m, k) => (k === "--accent" || k === "--text" ? m : t.vars.get(k) || m));
			}
		}
		return out;
	}

	const JetMix = { PARTS, variable, look, compile, themesWith, clockSample, fontFaces, isHex, light };
	if (typeof window !== "undefined") window.JetMix = JetMix;
	if (typeof module !== "undefined") module.exports = JetMix;
})();
