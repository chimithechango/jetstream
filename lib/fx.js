// Animated start page backgrounds drawn on a 2D canvas: Matrix, Starfield, Aurora,
// Constellation and Snow. app.js picks the effect and its options:
//   FxBackground.init(canvas)  ·  .set(mode, opts)  ·  .play()  ·  .pause()  ·  .setLowPower(bool)
// Each effect paints its own backdrop, so nothing behind the canvas shows through.
// With "reduce motion" on, the effect draws a settled still frame and doesn't animate.
"use strict";

window.FxBackground = (() => {
	let canvas, ctx, raf = 0, running = false, lowPower = false;
	let mode = null, fx = null, opts = {};
	let W = 0, H = 0, dpr = 1, last = 0;
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");
	const pointer = { x: -1e4, y: -1e4 };

	const CHARSETS = {
		katakana: "ｦｱｳｴｵｶｷｹｺｻｼｽｾｿﾀﾂﾃﾅﾆﾇﾈﾊﾋﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾜ012345789Z:.=*+-<>¦",
		binary: "01",
		hex: "0123456789ABCDEF",
		latin: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
		symbols: "!#$%&*+-/<=>?@^~|{}[]()",
	};

	const hexToRgb = (hex) => {
		const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(String(hex).trim());
		return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [140, 196, 255];
	};
	const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`;
	const rand = (a, b) => a + Math.random() * (b - a);

	// ---------- Matrix: falling columns of glyphs ----------
	const matrix = {
		cols: [], size: 18, chars: CHARSETS.katakana, acc: 0,
		reset() {
			this.size = Math.round(Math.max(10, Math.min(40, +opts.size || 18)) * dpr);
			this.chars = opts.chars === "custom" ? [...(opts.custom || "").replace(/\s+/g, "")].join("") || "JETSTREAM" : CHARSETS[opts.chars] || CHARSETS.katakana;
			const n = Math.ceil(W / this.size);
			const density = (opts.density ?? 70) / 100;
			this.cols = Array.from({ length: n }, () => ({
				y: Math.floor(rand(-H / this.size, 0)), // start above the top, at different heights
				on: Math.random() < density,
				speed: rand(0.6, 1.4), // some columns fall faster than others
				acc: 0,
			}));
			ctx.fillStyle = "#000";
			ctx.fillRect(0, 0, W, H);
		},
		glyph() { return this.chars[(Math.random() * this.chars.length) | 0]; },
		step(dt, t) {
			const s = this.size;
			const trail = (opts.trail ?? 60) / 100;
			// Fade what was drawn before; a longer trail fades less each step.
			ctx.fillStyle = `rgba(0,0,0,${0.02 + (1 - trail) * 0.22})`;
			ctx.fillRect(0, 0, W, H);
			ctx.font = `${opts.bold ? 700 : 500} ${s}px ui-monospace, "Cascadia Mono", Consolas, monospace`;
			ctx.textBaseline = "top";
			const rate = 4 + ((opts.speed ?? 50) / 100) * 36; // rows per second
			const density = (opts.density ?? 70) / 100;
			const base = hexToRgb(opts.color || "#39ff14");
			for (let i = 0; i < this.cols.length; i++) {
				const c = this.cols[i];
				c.acc += dt * rate * c.speed;
				while (c.acc >= 1) {
					c.acc -= 1;
					c.y++;
					if (!c.on) continue;
					const x = i * s, y = c.y * s;
					if (y >= -s && y < H) {
						const hue = `hsl(${(i * 7 + t * 40) % 360} 90% 55%)`;
						const body = opts.rainbow ? hue : rgba(base, 0.9);
						// The old head becomes part of the trail: redraw it in the column colour.
						ctx.fillStyle = "#000";
						ctx.fillRect(x, y - s, s, s);
						ctx.fillStyle = body;
						ctx.fillText(this.glyph(), x, y - s);
						// The new head is bright, close to white.
						if (opts.glow) {
							ctx.shadowColor = body;
							ctx.shadowBlur = s * 0.8;
						}
						ctx.fillStyle = opts.rainbow ? "#fff" : `rgb(${Math.min(255, base[0] + 170)},${Math.min(255, base[1] + 170)},${Math.min(255, base[2] + 170)})`;
						ctx.fillText(this.glyph(), x, y);
						ctx.shadowBlur = 0;
					}
					// Past the bottom: start again from the top after a random pause.
					if (y > H && Math.random() > 0.975 - (1 - density) * 0.02) {
						c.y = Math.floor(rand(-20, 0));
						c.speed = rand(0.6, 1.4);
						c.on = Math.random() < density;
					}
				}
				if (!c.on && c.y * s > H) {
					c.y = Math.floor(rand(-30, 0));
					c.on = Math.random() < density;
				}
			}
		},
	};

	// ---------- Starfield: flying forward through stars ----------
	const stars = {
		list: [],
		reset() {
			const n = Math.round(150 + ((opts.amount ?? 50) / 100) * 900);
			this.list = Array.from({ length: n }, () => this.spawn(true));
		},
		spawn(anyDepth) {
			return { x: rand(-1, 1), y: rand(-1, 1), z: anyDepth ? rand(0.05, 1) : 1, pz: 0 };
		},
		step(dt) {
			const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.7);
			g.addColorStop(0, "#0b1022");
			g.addColorStop(1, "#010205");
			ctx.fillStyle = g;
			ctx.fillRect(0, 0, W, H);
			const v = (0.04 + ((opts.speed ?? 50) / 100) * 0.5) * dt;
			const col = hexToRgb(opts.color);
			const f = Math.max(W, H) * 0.5;
			ctx.lineCap = "round";
			for (const s of this.list) {
				s.pz = s.z;
				s.z -= v;
				if (s.z <= 0.02) {
					Object.assign(s, this.spawn(false));
					continue;
				}
				const x = W / 2 + (s.x / s.z) * f, y = H / 2 + (s.y / s.z) * f;
				const px = W / 2 + (s.x / s.pz) * f, py = H / 2 + (s.y / s.pz) * f;
				if (x < -50 || x > W + 50 || y < -50 || y > H + 50) {
					Object.assign(s, this.spawn(false));
					continue;
				}
				const near = 1 - s.z;
				// Nearer stars are bigger, brighter and closer to white.
				ctx.strokeStyle = `rgba(${col[0] + (255 - col[0]) * near},${col[1] + (255 - col[1]) * near},${col[2] + (255 - col[2]) * near},${0.25 + near * 0.75})`;
				ctx.lineWidth = 0.6 + near * 2.4;
				ctx.beginPath();
				ctx.moveTo(px, py);
				ctx.lineTo(x, y);
				ctx.stroke();
			}
		},
	};

	// ---------- Aurora: slow glowing ribbons of colour ----------
	const aurora = {
		t: 0,
		reset() {},
		step(dt) {
			this.t += dt * (0.05 + ((opts.speed ?? 50) / 100) * 0.35);
			const t = this.t;
			ctx.globalCompositeOperation = "source-over";
			const sky = ctx.createLinearGradient(0, 0, 0, H);
			sky.addColorStop(0, "#03050b");
			sky.addColorStop(1, "#0a1020");
			ctx.fillStyle = sky;
			ctx.fillRect(0, 0, W, H);
			ctx.globalCompositeOperation = "lighter";
			const palette = [hexToRgb(opts.color), hexToRgb(opts.color2 || "#7c3aed"), hexToRgb(opts.color3 || "#22d3ee")];
			const bands = 3 + Math.round(((opts.amount ?? 50) / 100) * 3);
			ctx.filter = `blur(${Math.round(H * 0.035)}px)`; // soft edges (ignored where unsupported)
			for (let b = 0; b < bands; b++) {
				const col = palette[b % palette.length];
				const yBase = H * (0.22 + b * (0.5 / bands));
				ctx.beginPath();
				ctx.moveTo(0, H);
				for (let x = 0; x <= W; x += W / 40) {
					const k = x / W;
					const y = yBase + Math.sin(k * 3.2 + t * (1 + b * 0.3) + b) * H * 0.08 + Math.sin(k * 7.1 - t * 1.7 + b * 2) * H * 0.03;
					ctx.lineTo(x, y);
				}
				ctx.lineTo(W, H);
				ctx.closePath();
				const g = ctx.createLinearGradient(0, yBase - H * 0.12, 0, yBase + H * 0.45);
				g.addColorStop(0, rgba(col, 0));
				g.addColorStop(0.18, rgba(col, 0.32));
				g.addColorStop(0.6, rgba(col, 0.06));
				g.addColorStop(1, rgba(col, 0));
				ctx.fillStyle = g;
				ctx.fill();
			}
			ctx.globalCompositeOperation = "source-over";
			ctx.filter = "none";
		},
	};

	// ---------- Constellation: drifting dots joined when close, reaching for the pointer ----------
	const constellation = {
		list: [],
		reset() {
			const n = Math.round(((W * H) / 1e6) * (30 + ((opts.amount ?? 50) / 100) * 110));
			this.list = Array.from({ length: Math.max(20, n) }, () => ({ x: rand(0, W), y: rand(0, H), vx: rand(-1, 1), vy: rand(-1, 1) }));
		},
		step(dt) {
			const g = ctx.createLinearGradient(0, 0, W, H);
			g.addColorStop(0, opts.bg1 || "#101a2c");
			g.addColorStop(1, opts.bg2 || "#05080f");
			ctx.fillStyle = g;
			ctx.fillRect(0, 0, W, H);
			const v = (8 + ((opts.speed ?? 50) / 100) * 60) * dt * dpr;
			const col = hexToRgb(opts.color);
			const reach = 130 * dpr;
			const pts = this.list;
			for (const p of pts) {
				p.x += p.vx * v;
				p.y += p.vy * v;
				if (p.x < 0 || p.x > W) p.vx *= -1;
				if (p.y < 0 || p.y > H) p.vy *= -1;
			}
			ctx.lineWidth = 1 * dpr;
			const all = pointer.x > -1e3 ? pts.concat([{ x: pointer.x * dpr, y: pointer.y * dpr, me: true }]) : pts;
			for (let i = 0; i < all.length; i++) {
				const a = all[i];
				for (let j = i + 1; j < all.length; j++) {
					const b = all[j];
					const dx = a.x - b.x, dy = a.y - b.y;
					const d2 = dx * dx + dy * dy;
					const r = b.me ? reach * 1.6 : reach;
					if (d2 > r * r) continue;
					ctx.strokeStyle = rgba(col, (1 - Math.sqrt(d2) / r) * (b.me ? 0.7 : 0.4));
					ctx.beginPath();
					ctx.moveTo(a.x, a.y);
					ctx.lineTo(b.x, b.y);
					ctx.stroke();
				}
			}
			ctx.fillStyle = rgba(col, 0.9);
			for (const p of pts) {
				ctx.beginPath();
				ctx.arc(p.x, p.y, 1.8 * dpr, 0, Math.PI * 2);
				ctx.fill();
			}
		},
	};

	// ---------- Snow: soft flakes drifting down ----------
	const snow = {
		list: [], t: 0,
		reset() {
			const n = Math.round(80 + ((opts.amount ?? 50) / 100) * 520);
			this.list = Array.from({ length: n }, () => this.spawn(true));
		},
		spawn(anywhere) {
			const z = rand(0.3, 1); // depth: near flakes are bigger and faster
			return { x: rand(0, W), y: anywhere ? rand(0, H) : rand(-40, -5), z, phase: rand(0, 6.3) };
		},
		step(dt) {
			this.t += dt;
			const g = ctx.createLinearGradient(0, 0, 0, H);
			g.addColorStop(0, opts.bg1 || "#1b2640");
			g.addColorStop(1, opts.bg2 || "#0a0f1a");
			ctx.fillStyle = g;
			ctx.fillRect(0, 0, W, H);
			const v = (20 + ((opts.speed ?? 50) / 100) * 120) * dt * dpr;
			// Snow stays mostly white, with a hint of the chosen colour.
			const col = hexToRgb(opts.color).map((c) => Math.round(c * 0.3 + 255 * 0.7));
			for (const f of this.list) {
				f.y += v * f.z;
				f.x += Math.sin(this.t * 0.8 + f.phase) * 0.4 * dpr * f.z;
				if (f.y > H + 10) Object.assign(f, this.spawn(false));
				ctx.fillStyle = rgba(col, 0.25 + f.z * 0.6);
				ctx.beginPath();
				ctx.arc(f.x, f.y, (0.8 + f.z * 2.6) * dpr, 0, Math.PI * 2);
				ctx.fill();
			}
		},
	};

	const EFFECTS = { matrix, stars, aurora, constellation, snow };

	function resize() {
		if (!canvas) return;
		dpr = Math.min(lowPower ? 1 : 1.5, devicePixelRatio || 1);
		// Aurora is all soft gradients, so it can be drawn small and stretched.
		const scale = mode === "aurora" ? dpr * 0.35 : dpr;
		const w = Math.round(innerWidth * scale), h = Math.round(innerHeight * scale);
		if (w === canvas.width && h === canvas.height) return false;
		canvas.width = W = w;
		canvas.height = H = h;
		return true;
	}

	function frame(now) {
		if (!running) return;
		raf = requestAnimationFrame(frame);
		// Matrix and the effects in Lite mode run at about 30 fps; the rest at the screen's rate.
		const minGap = mode === "matrix" || lowPower ? 1000 / 31 : 0;
		if (now - last < minGap) return;
		const dt = Math.min(0.1, (now - last) / 1000 || 0.016);
		last = now;
		fx.step(dt, now / 1000);
	}

	// A still frame for "reduce motion": run the effect for a moment, then stop.
	function settle() {
		for (let i = 0; i < 90; i++) fx.step(1 / 30, i / 30);
	}

	function restart() {
		if (!fx) return;
		resize();
		fx.reset();
		if (reduced.matches) settle();
	}

	return {
		modes: Object.keys(EFFECTS),
		init(el) {
			if (canvas) return;
			canvas = el;
			ctx = canvas.getContext("2d");
			addEventListener("resize", () => {
				if (fx && resize()) restart();
			});
			addEventListener("pointermove", (e) => ((pointer.x = e.clientX), (pointer.y = e.clientY)), { passive: true });
			document.addEventListener("pointerleave", () => ((pointer.x = pointer.y = -1e4)));
			reduced.addEventListener?.("change", () => (reduced.matches ? this.pause() : this.play()));
		},
		// Switch effect or change its options. Options that change the layout (size, amount, characters) start it afresh.
		set(next, o = {}) {
			const key = JSON.stringify(o);
			const changed = next !== mode || key !== JSON.stringify(opts);
			const relayout = next !== mode || ["size", "chars", "custom", "density", "amount"].some((k) => o[k] !== opts[k]);
			opts = o;
			mode = next;
			fx = EFFECTS[next] || null;
			if (changed && relayout) restart();
		},
		play() {
			if (!fx || running) return;
			if (reduced.matches) return settle();
			running = true;
			last = performance.now();
			raf = requestAnimationFrame(frame);
		},
		pause() {
			running = false;
			cancelAnimationFrame(raf);
		},
		setLowPower(on) {
			if (lowPower === !!on) return;
			lowPower = !!on;
			if (fx) restart();
		},
	};
})();
