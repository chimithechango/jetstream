// "Parallax" background for the start page: layered scenes that move with the pointer (or
// with the tilt of a phone), like Lively Wallpaper's Parallax.js wallpaper. The movement is
// Parallax.js by Matthew Wagerfield (https://github.com/wagerfield/parallax, MIT, see
// vendor/parallax/LICENSE), loaded the first time it's needed. The scenes are drawn here as SVG.
//   ParallaxBackground.init(container, base)  ·  .set({ scene, amount, color, image })  ·  .play()  ·  .pause()
"use strict";

window.ParallaxBackground = (() => {
	let box, base, lib = null, plx = null, key = "", opts = {};
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");

	// ---------- Drawing helpers ----------
	// The same "random" numbers every time, so a scene always looks the same.
	const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
	const hex = (c) => {
		const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(c || "");
		return m ? [1, 2, 3].map((i) => parseInt(m[i], 16)) : [140, 196, 255];
	};
	// Mix toward white (k > 0) or black (k < 0).
	const shade = (c, k) => {
		const [r, g, b] = hex(c).map((v) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)));
		return `rgb(${r},${g},${b})`;
	};
	const svg = (body, defs = "") =>
		`<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs>${body}</svg>`;
	// A jagged ridge from left to right, filled down to the bottom.
	function ridge(rand, y, rough, steps, fill) {
		let d = `M-50 900 L-50 ${y}`;
		for (let i = 0; i <= steps; i++) {
			const x = -50 + (i / steps) * 1700;
			d += ` L${x.toFixed(0)} ${(y + (rand() - 0.5) * rough).toFixed(0)}`;
		}
		return `<path d="${d} L1650 900 Z" fill="${fill}"/>`;
	}
	function stars(rand, n, maxR, color = "#fff") {
		let s = "";
		for (let i = 0; i < n; i++) {
			s += `<circle cx="${(rand() * 1600).toFixed(0)}" cy="${(rand() * 900).toFixed(0)}" r="${(0.4 + rand() * maxR).toFixed(1)}" fill="${color}" opacity="${(0.35 + rand() * 0.65).toFixed(2)}"/>`;
		}
		return s;
	}
	function pines(rand, y, n, h, fill) {
		let s = "";
		for (let i = 0; i < n; i++) {
			const x = (i / n) * 1700 - 50 + rand() * 30, th = h * (0.6 + rand() * 0.6), w = th * 0.32;
			s += `<path d="M${x} ${y - th} L${x + w} ${y + 10} L${x - w} ${y + 10} Z" fill="${fill}"/>`;
		}
		return s + `<rect x="-50" y="${y}" width="1700" height="${900 - y}" fill="${fill}"/>`;
	}

	// ---------- Scenes: back layer first; depth is how far each layer moves ----------
	const SCENES = {
		mountains(c) {
			const r = seeded(7);
			return [
				[0, svg(`<rect width="1600" height="900" fill="url(#sky)"/>`,
					`<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(c, -0.85)}"/><stop offset=".6" stop-color="${shade(c, -0.45)}"/><stop offset="1" stop-color="${shade(c, 0.35)}"/></linearGradient>`)],
				[0.1, svg(stars(r, 160, 1.3))],
				[0.2, svg(`<circle cx="1120" cy="330" r="70" fill="${shade(c, 0.85)}" opacity=".95"/><circle cx="1120" cy="330" r="140" fill="${shade(c, 0.6)}" opacity=".12"/>`)],
				[0.35, svg(ridge(r, 560, 160, 14, shade(c, -0.35)))],
				[0.55, svg(ridge(r, 640, 130, 18, shade(c, -0.55)))],
				[0.75, svg(ridge(r, 720, 90, 24, shade(c, -0.72)))],
				[1, svg(pines(r, 830, 46, 120, shade(c, -0.88)))],
			];
		},
		city(c) {
			const r = seeded(11);
			const block = (y0, n, minH, maxH, fill, lit) => {
				let s = "";
				for (let i = 0; i < n; i++) {
					const w = 60 + r() * 90, x = (i / n) * 1700 - 60 + r() * 20, h = minH + r() * (maxH - minH), top = 900 - y0 - h;
					s += `<rect x="${x.toFixed(0)}" y="${top.toFixed(0)}" width="${w.toFixed(0)}" height="${(h + y0).toFixed(0)}" fill="${fill}"/>`;
					if (lit) {
						for (let yy = top + 12; yy < 900 - y0 - 8; yy += 15) {
							for (let xx = x + 8; xx < x + w - 9; xx += 12) if (r() < lit) s += `<rect x="${xx.toFixed(0)}" y="${yy.toFixed(0)}" width="5" height="7" fill="${shade(c, 0.55)}" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`;
						}
					}
				}
				return s;
			};
			return [
				[0, svg(`<rect width="1600" height="900" fill="url(#sky)"/>`,
					`<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#04050c"/><stop offset=".7" stop-color="${shade(c, -0.7)}"/><stop offset="1" stop-color="${shade(c, -0.35)}"/></linearGradient>`)],
				[0.1, svg(stars(r, 90, 1))],
				[0.3, svg(block(120, 22, 140, 380, shade(c, -0.72), 0))],
				[0.6, svg(block(60, 16, 120, 330, shade(c, -0.82), 0.18))],
				[1, svg(block(0, 11, 90, 260, shade(c, -0.92), 0.28))],
			];
		},
		space(c) {
			const r = seeded(3);
			return [
				[0, svg(`<rect width="1600" height="900" fill="#03040a"/><ellipse cx="500" cy="380" rx="620" ry="260" fill="url(#neb)"/><ellipse cx="1200" cy="620" rx="500" ry="200" fill="url(#neb2)"/>`,
					`<radialGradient id="neb"><stop offset="0" stop-color="${c}" stop-opacity=".35"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><radialGradient id="neb2"><stop offset="0" stop-color="#b06bff" stop-opacity=".28"/><stop offset="1" stop-color="#b06bff" stop-opacity="0"/></radialGradient>`)],
				[0.15, svg(stars(r, 260, 1))],
				[0.35, svg(stars(r, 70, 1.8, shade(c, 0.7)))],
				[0.6, svg(`<circle cx="1180" cy="300" r="150" fill="url(#pl)"/><ellipse cx="1180" cy="300" rx="250" ry="40" fill="none" stroke="${shade(c, 0.5)}" stroke-width="6" opacity=".55" transform="rotate(-18 1180 300)"/>`,
					`<radialGradient id="pl" cx=".35" cy=".35"><stop offset="0" stop-color="${shade(c, 0.5)}"/><stop offset="1" stop-color="${shade(c, -0.75)}"/></radialGradient>`)],
				[1, svg(`<circle cx="260" cy="760" r="60" fill="url(#mo)"/>`,
					`<radialGradient id="mo" cx=".3" cy=".3"><stop offset="0" stop-color="#e6e9f0"/><stop offset="1" stop-color="#3a3f4c"/></radialGradient>`)],
			];
		},
		// The demo from Parallax.js's own examples: nested pentagons.
		pentagons(c) {
			const pent = (rad) => {
				let d = "";
				for (let i = 0; i < 5; i++) {
					const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
					d += (i ? " L" : "M") + (800 + Math.cos(a) * rad).toFixed(1) + " " + (470 + Math.sin(a) * rad).toFixed(1);
				}
				return `<path d="${d} Z" fill="none" stroke="${c}" stroke-width="6" stroke-opacity=".7" stroke-linejoin="miter"/>`;
			};
			return [[0, svg(`<rect width="1600" height="900" fill="#111"/>`)]].concat(
				[60, 110, 160, 210, 260, 310].map((rad, i) => [(i + 1) / 6, svg(pent(rad))]),
			);
		},
		// Your picture at the back, with soft lights drifting in front of it.
		picture(c, image) {
			const r = seeded(5);
			const lights = (n, rr, op) => {
				let s = "";
				for (let i = 0; i < n; i++) s += `<circle cx="${(r() * 1600).toFixed(0)}" cy="${(r() * 900).toFixed(0)}" r="${(rr * (0.5 + r())).toFixed(0)}" fill="url(#gl)" opacity="${op}"/>`;
				return s;
			};
			const glow = `<radialGradient id="gl"><stop offset="0" stop-color="${shade(c, 0.7)}" stop-opacity=".8"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
			return [
				[0.2, `<div class="plx-photo" style="background-image:url('${String(image).replace(/'/g, "%27")}')"></div>`],
				[0.6, svg(lights(10, 14, 0.7), glow)],
				[1, svg(lights(6, 40, 0.35), glow)],
			];
		},
	};

	function build() {
		const layers = (SCENES[opts.scene] || SCENES.mountains)(opts.color || "#8cc4ff", opts.image);
		box.innerHTML = `<div class="plx-scene">${layers.map(([d, html]) => `<div class="plx-layer" data-depth="${d}">${html}</div>`).join("")}</div>`;
	}
	function loadLib() {
		lib ||= new Promise((resolve, reject) => {
			const s = document.createElement("script");
			s.src = base + "vendor/parallax/parallax.min.js";
			s.onload = () => (window.Parallax ? resolve(window.Parallax) : reject(new Error("Parallax.js didn't load")));
			s.onerror = () => reject(new Error("Parallax.js didn't load"));
			document.head.appendChild(s);
		});
		return lib;
	}
	async function start() {
		const Parallax = await loadLib();
		const scene = box.querySelector(".plx-scene");
		if (!scene || plx) return;
		const k = 2 + ((opts.amount ?? 50) / 100) * 18; // how far the front layer moves
		plx = new Parallax(scene, {
			relativeInput: false, hoverOnly: false, scalarX: k, scalarY: k * 0.8, frictionX: 0.08, frictionY: 0.08,
			invertX: !opts.invert, invertY: !opts.invert, pointerEvents: false, selector: ".plx-layer",
		});
	}
	function stop() {
		plx?.destroy();
		plx = null;
	}

	return {
		init(el, b) {
			box = el;
			base = b;
		},
		// Draw the scene again only when something it shows has changed.
		set(o) {
			opts = o;
			const next = JSON.stringify([o.scene, o.color, o.scene === "picture" ? o.image : ""]);
			const motion = JSON.stringify([o.amount, o.invert]);
			if (next !== key) {
				key = next;
				stop();
				build();
				box.dataset.motion = motion;
			} else if (box.dataset.motion !== motion) {
				box.dataset.motion = motion;
				stop();
			}
		},
		async play() {
			if (reduced.matches || plx) return;
			try {
				await start();
			} catch (e) {
				console.warn("Parallax background stays still:", e);
			}
		},
		pause: stop,
	};
})();
