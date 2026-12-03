// iOS-style "liquid glass": the background behind an element is bent at its rounded edges like
// a thick glass lens, blurred slightly, saturated and given a bright rim.
//
// Technique adapted from "liquid-glass" (SVG version) by Archis Vaze:
//   https://github.com/archisvaze/liquid-glass
//
//   MIT License
//
//   Copyright (c) 2026 Archis Vaze
//
//   Permission is hereby granted, free of charge, to any person obtaining a copy of this software
//   and associated documentation files (the "Software"), to deal in the Software without
//   restriction, including without limitation the rights to use, copy, modify, merge, publish,
//   distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
//   Software is furnished to do so, subject to the following conditions:
//
//   The above copyright notice and this permission notice shall be included in all copies or
//   substantial portions of the Software.
//
//   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING
//   BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
//   NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
//   DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
//   OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
//
// How it works: each glass element gets an SVG <filter>, used as `backdrop-filter: url(#id)` on a
// pseudo-element behind its content. The filter displaces the backdrop with a generated map
// (red = x shift, green = y shift; only a band along the rounded edge is shifted, following a
// convex "squircle" glass profile refracted with Snell's law). The maps match the element's exact
// size and corner radius, so they're rebuilt whenever the element is resized.
//
// Speed: the backdrop (the rain) changes every frame, so the filter runs every frame. To keep
// that cheap, the SVG filter only does the displacement; blur and saturation use the browser's
// built-in (GPU) filters, and the rim highlight is a still image drawn as a background instead of
// being blended inside the filter. Elements attached with { refract: false } get the glass rim
// and tint but no per-frame filter at all.
//
// Only Chromium (Chrome, Edge, Opera, Brave) supports SVG filters in backdrop-filter; other
// browsers keep the normal frosted glass.
"use strict";

window.LiquidGlass = (() => {
	const NS = "http://www.w3.org/2000/svg";
	const supported =
		/Chrome\/|Chromium\//.test(navigator.userAgent) &&
		!/Firefox\//.test(navigator.userAgent) &&
		CSS.supports("backdrop-filter", "url(#x)");

	const DEFAULTS = {
		thickness: 70, // how tall the glass "lens" is: more = stronger bending at the edge
		bezel: 26, // width of the curved band along the edge, in px
		ior: 2.6, // index of refraction
		blur: 0.6, // backdrop blur, in px
		saturation: 1.6,
		specular: 0.55, // rim highlight strength
		tint: "rgba(255, 255, 255, 0.05)",
		refract: true, // false = rim and tint only (no per-frame filter), for small or numerous elements
	};
	const mapCache = new Map(); // same size + shape + options -> generated maps (e.g. all shortcut tiles)

	let svg = null;
	let nextId = 1;
	let enabled = false;
	const items = new Map(); // element -> { id, opts, key, filter }

	const ro = new ResizeObserver((entries) => {
		for (const e of entries) schedule(e.target);
	});

	function ensureSvg() {
		if (svg) return;
		svg = document.createElementNS(NS, "svg");
		svg.setAttribute("aria-hidden", "true");
		svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
		svg.appendChild(document.createElementNS(NS, "defs"));
		document.body.appendChild(svg);
	}

	// Glass surface height across the bezel, 0 at the edge to 1 at the flat top (convex squircle).
	const surface = (t) => Math.pow(1 - Math.pow(1 - t, 4), 0.25);

	// How far (px) light is bent sideways at each point of the bezel, edge (0) to inside (1).
	function refractionProfile(bezel, thickness, ior, samples = 96) {
		const out = new Float32Array(samples);
		const eta = 1 / ior;
		for (let i = 0; i < samples; i++) {
			const t = i / samples;
			const dt = 1 / samples;
			const slope = ((surface(Math.min(1, t + dt)) - surface(t)) / dt) * (thickness / bezel);
			const incidence = Math.atan(slope); // angle between the surface normal and straight down
			const refracted = Math.asin(Math.min(1, Math.sin(incidence) * eta));
			const height = surface(t) * thickness;
			out[i] = Math.tan(incidence - refracted) * height;
		}
		return out;
	}

	// Distance from the edge of a rounded rectangle and the outward normal there.
	function edgeInfo(x, y, w, h, r) {
		const cx = w / 2, cy = h / 2;
		const dx = x - cx, dy = y - cy;
		const px = Math.abs(dx) - (w / 2 - r);
		const py = Math.abs(dy) - (h / 2 - r);
		if (px > 0 && py > 0) {
			const len = Math.hypot(px, py) || 1;
			return { d: r - len, nx: (Math.sign(dx) * px) / len, ny: (Math.sign(dy) * py) / len };
		}
		if (px > py) return { d: w / 2 - Math.abs(dx), nx: Math.sign(dx), ny: 0 };
		return { d: h / 2 - Math.abs(dy), nx: 0, ny: Math.sign(dy) };
	}

	function makeMaps(w, h, r, o) {
		const key = [w, h, r, o.bezel, o.thickness, o.ior, o.specular, o.refract].join("|");
		if (!mapCache.has(key)) {
			if (mapCache.size > 40) mapCache.clear();
			mapCache.set(key, generateMaps(w, h, r, o));
		}
		return mapCache.get(key);
	}

	function generateMaps(w, h, r, o) {
		const bezel = Math.max(2, Math.min(o.bezel, r > 2 ? r - 1 : o.bezel, Math.min(w, h) / 2 - 1));
		const profile = refractionProfile(bezel, o.thickness, o.ior);
		let maxDisp = 0;
		for (const v of profile) maxDisp = Math.max(maxDisp, Math.abs(v));
		maxDisp ||= 1;

		const disp = o.refract ? new ImageData(w, h) : null;
		const spec = new ImageData(w, h);
		const light = [Math.cos(-Math.PI / 3), Math.sin(-Math.PI / 3)]; // from the top left
		const specBand = bezel * 1.6;
		for (let y = 0; y < h; y++) {
			for (let x = 0; x < w; x++) {
				const i = (y * w + x) * 4;
				const { d, nx, ny } = edgeInfo(x + 0.5, y + 0.5, w, h, r);
				if (disp) {
					let R = 128, G = 128;
					if (d >= 0 && d < bezel) {
						const v = profile[Math.min(profile.length - 1, Math.floor((d / bezel) * profile.length))] / maxDisp;
						// Sample from further inside, so the background appears pulled in over the rim.
						R = 128 - nx * v * 127;
						G = 128 - ny * v * 127;
					}
					disp.data[i] = R;
					disp.data[i + 1] = G;
					disp.data[i + 2] = 128;
					disp.data[i + 3] = 255;
				}
				if (d >= 0 && d < specBand) {
					const falloff = Math.pow(1 - d / specBand, 2.2);
					const facing = Math.abs(nx * light[0] + ny * light[1]);
					spec.data[i] = spec.data[i + 1] = spec.data[i + 2] = 255;
					spec.data[i + 3] = Math.round(255 * o.specular * falloff * (0.35 + 0.65 * facing));
				}
			}
		}
		const toUrl = (img) => {
			const c = document.createElement("canvas");
			c.width = w;
			c.height = h;
			c.getContext("2d").putImageData(img, 0, 0);
			return c.toDataURL();
		};
		return { dispUrl: disp && toUrl(disp), specUrl: toUrl(spec), scale: maxDisp * 2 };
	}

	function el(name, attrs, children = []) {
		const n = document.createElementNS(NS, name);
		for (const k in attrs) n.setAttribute(k, attrs[k]);
		for (const c of children) n.appendChild(c);
		return n;
	}

	function build(target) {
		const item = items.get(target);
		if (!item || !enabled) return;
		// The glass layer fills the padding box (inside the border).
		const w = target.clientWidth, h = target.clientHeight;
		if (w < 4 || h < 4) return;
		const cs = getComputedStyle(target);
		const r = Math.max(0, Math.min((parseFloat(cs.borderTopLeftRadius) || 0) - (parseFloat(cs.borderTopWidth) || 0), Math.min(w, h) / 2));
		const key = `${w}x${h}r${r}`;
		if (key === item.key) return;
		item.key = key;

		const o = item.opts;
		const { dispUrl, specUrl, scale } = makeMaps(w, h, r, o);
		// The rim highlight is a still picture, so it costs nothing per frame.
		target.style.setProperty("--lg-spec", `url("${specUrl}")`);
		item.filter?.remove();
		item.filter = null;
		if (!o.refract) {
			target.style.setProperty("--lg-filter", "none");
			return;
		}
		const id = `${item.id}-${++item.version}`; // a fresh id makes Chromium use the new filter
		const filter = el("filter", { id, x: "0%", y: "0%", width: "100%", height: "100%", "color-interpolation-filters": "sRGB" }, [
			el("feImage", { href: dispUrl, x: 0, y: 0, width: w, height: h, preserveAspectRatio: "none", result: "dmap" }),
			el("feDisplacementMap", { in: "SourceGraphic", in2: "dmap", scale, xChannelSelector: "R", yChannelSelector: "G" }),
		]);
		item.filter = filter;
		svg.firstChild.appendChild(filter);
		// Displacement in SVG, then the browser's own fast blur and saturation.
		target.style.setProperty("--lg-filter", `url(#${id}) blur(${o.blur}px) saturate(${o.saturation})`);
	}

	const pending = new Set();
	let timer = 0;
	function schedule(target) {
		pending.add(target);
		clearTimeout(timer);
		timer = setTimeout(() => {
			for (const t of pending) build(t);
			pending.clear();
		}, 60);
	}

	// Make an element liquid glass. Safe to call again for the same element.
	function attach(target, opts = {}) {
		if (!supported || items.has(target)) return;
		ensureSvg();
		items.set(target, { id: `lg-${nextId++}`, opts: { ...DEFAULTS, ...opts }, key: null, filter: null, version: 0 });
		target.style.setProperty("--lg-tint", opts.tint || DEFAULTS.tint);
		if (opts.refract === false) target.classList.add("lg-flat");
		ro.observe(target);
		if (enabled) {
			target.classList.add("lg");
			schedule(target);
		}
	}

	function detach(target) {
		const item = items.get(target);
		if (!item) return;
		item.filter?.remove();
		ro.unobserve(target);
		target.classList.remove("lg");
		target.style.removeProperty("--lg-filter");
		target.style.removeProperty("--lg-spec");
		items.delete(target);
	}

	// Turn the effect on or off everywhere (elements keep their normal look when off).
	function setEnabled(on) {
		enabled = !!on && supported;
		for (const [target, item] of items) {
			target.classList.toggle("lg", enabled);
			if (enabled) {
				item.key = null;
				schedule(target);
			}
		}
	}

	return { supported, attach, detach, setEnabled, get enabled() { return enabled; } };
})();
