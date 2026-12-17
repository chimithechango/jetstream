// Animated start page backgrounds drawn on a 2D canvas: Matrix, Starfield, Aurora,
// Constellation, Waves, Fireflies, Lava lamp (blobs), Synthwave and Fireworks. (Snow is hcodes/snowflakes, in vendor/snowflakes.)
// app.js picks the effect and its options:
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

	// Mix a colour toward white (k > 0) or black (k < 0).
	const shade = ([r, g, b], k) => (k >= 0 ? [r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k] : [r * (1 + k), g * (1 + k), b * (1 + k)]).map(Math.round);
	const speedOf = (lo, hi) => lo + ((opts.speed ?? 50) / 100) * (hi - lo);
	const amountOf = (lo, hi) => lo + ((opts.amount ?? 50) / 100) * (hi - lo);

	// ---------- Waves: layers of rolling water, lighter at the back ----------
	const waves = {
		t: 0,
		reset() {},
		step(dt) {
			this.t += dt * speedOf(0.15, 1.2);
			const t = this.t, col = hexToRgb(opts.color);
			const sky = ctx.createLinearGradient(0, 0, 0, H);
			sky.addColorStop(0, rgba(shade(col, -0.88), 1));
			sky.addColorStop(1, rgba(shade(col, -0.7), 1));
			ctx.fillStyle = sky;
			ctx.fillRect(0, 0, W, H);
			const layers = Math.round(amountOf(3, 7));
			for (let i = 0; i < layers; i++) {
				const k = i / (layers - 1 || 1); // 0 = back, 1 = front
				const yBase = H * (0.5 + k * 0.36);
				const amp = H * (0.018 + k * 0.035);
				const len = 1.6 + i * 0.7;
				ctx.beginPath();
				ctx.moveTo(0, H);
				for (let x = 0; x <= W + 8; x += 8) {
					const u = x / W;
					const y = yBase + Math.sin(u * Math.PI * len + t * (0.8 + k) + i * 1.7) * amp + Math.sin(u * Math.PI * len * 2.3 - t * 1.3 + i) * amp * 0.35;
					ctx.lineTo(x, y);
				}
				ctx.lineTo(W, H);
				ctx.closePath();
				const c = shade(col, -0.25 - k * 0.6); // the front waves are darkest, so text over them stays readable
				const g = ctx.createLinearGradient(0, yBase - amp, 0, H);
				g.addColorStop(0, rgba(shade(c, 0.12), 1));
				g.addColorStop(1, rgba(shade(c, -0.55), 1));
				ctx.fillStyle = g;
				ctx.fill();
			}
		},
	};

	// ---------- Fireflies: soft glowing lights drifting in the dark ----------
	const fireflies = {
		list: [],
		reset() {
			const n = Math.round(amountOf(30, 180) * Math.max(0.5, (W * H) / (1600 * 900 * dpr * dpr)));
			this.list = Array.from({ length: n }, () => ({
				x: rand(0, W), y: rand(0, H), r: rand(1.5, 4.5) * dpr, a: rand(0, Math.PI * 2), turn: rand(-1, 1),
				phase: rand(0, Math.PI * 2), blink: rand(0.6, 1.6), bokeh: Math.random() < 0.18,
			}));
		},
		step(dt, t) {
			const col = hexToRgb(opts.color);
			const g = ctx.createRadialGradient(W / 2, H, 0, W / 2, H, Math.max(W, H));
			g.addColorStop(0, rgba(shade(col, -0.82), 1));
			g.addColorStop(1, "#020304");
			ctx.fillStyle = g;
			ctx.fillRect(0, 0, W, H);
			const v = speedOf(6, 60) * dpr * dt;
			ctx.globalCompositeOperation = "lighter";
			for (const f of this.list) {
				f.turn += rand(-1, 1) * dt * 2;
				f.turn = Math.max(-1.2, Math.min(1.2, f.turn));
				f.a += f.turn * dt;
				f.x += Math.cos(f.a) * v;
				f.y += Math.sin(f.a) * v - v * 0.15;
				if (f.x < -20) f.x = W + 20; else if (f.x > W + 20) f.x = -20;
				if (f.y < -20) f.y = H + 20; else if (f.y > H + 20) f.y = -20;
				const glow = 0.35 + 0.65 * Math.max(0, Math.sin(t * f.blink + f.phase));
				const r = f.bokeh ? f.r * 7 : f.r * 4;
				const halo = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
				halo.addColorStop(0, rgba(shade(col, 0.6), (f.bokeh ? 0.18 : 0.9) * glow));
				halo.addColorStop(f.bokeh ? 0.8 : 0.25, rgba(col, (f.bokeh ? 0.12 : 0.35) * glow));
				halo.addColorStop(1, rgba(col, 0));
				ctx.fillStyle = halo;
				ctx.beginPath();
				ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
				ctx.fill();
			}
			ctx.globalCompositeOperation = "source-over";
		},
	};

	// ---------- Lava lamp: big soft blobs of colour that drift and merge ----------
	const blobs = {
		list: [],
		reset() {
			const n = Math.round(amountOf(4, 9));
			this.list = Array.from({ length: n }, (_, i) => ({
				x: rand(0.1, 0.9), y: rand(0.1, 0.9), r: rand(0.22, 0.4), sx: rand(0.3, 1), sy: rand(0.3, 1), p: rand(0, 6), hue: i,
			}));
			this.t = rand(0, 100);
		},
		t: 0,
		step(dt) {
			this.t += dt * speedOf(0.05, 0.6);
			const t = this.t, col = hexToRgb(opts.color);
			const palette = [col, hexToRgb(opts.color2 || "#ff3ea5"), hexToRgb(opts.color3 || "#7c3aed"), shade(col, -0.35)];
			ctx.fillStyle = rgba(shade(col, -0.9), 1);
			ctx.fillRect(0, 0, W, H);
			ctx.globalCompositeOperation = "lighter";
			const m = Math.max(W, H);
			for (const b of this.list) {
				const x = (0.5 + Math.sin(t * b.sx + b.p) * 0.42 * (b.x + 0.3)) * W;
				const y = (0.5 + Math.cos(t * b.sy + b.p * 1.3) * 0.42 * (b.y + 0.3)) * H;
				const r = m * b.r * (0.85 + Math.sin(t * 0.7 + b.p) * 0.15);
				const c = palette[b.hue % palette.length];
				const g = ctx.createRadialGradient(x, y, 0, x, y, r);
				g.addColorStop(0, rgba(c, 0.55));
				g.addColorStop(0.5, rgba(c, 0.22));
				g.addColorStop(1, rgba(c, 0));
				ctx.fillStyle = g;
				ctx.fillRect(x - r, y - r, r * 2, r * 2);
			}
			ctx.globalCompositeOperation = "source-over";
		},
	};

	// ---------- Synthwave: a striped sun over an endless neon grid ----------
	const synthwave = {
		z: 0,
		reset() {},
		step(dt) {
			this.z = (this.z + dt * speedOf(0.15, 2.2)) % 1;
			const col = hexToRgb(opts.color), pink = hexToRgb(opts.color2 || "#ff3ea5");
			const hz = H * 0.58;
			const sky = ctx.createLinearGradient(0, 0, 0, hz);
			sky.addColorStop(0, "#07021a");
			sky.addColorStop(1, rgba(shade(pink, -0.6), 1));
			ctx.fillStyle = sky;
			ctx.fillRect(0, 0, W, hz);
			// Sun with slats cut out of its lower half.
			const R = Math.min(W, H) * 0.22, cx = W / 2, cy = hz - R * 0.35;
			const sun = ctx.createLinearGradient(0, cy - R, 0, cy + R);
			sun.addColorStop(0, "#ffd36b");
			sun.addColorStop(1, rgba(pink, 1));
			ctx.save();
			ctx.beginPath();
			ctx.rect(0, 0, W, hz);
			ctx.clip();
			ctx.fillStyle = sun;
			ctx.shadowColor = rgba(pink, 0.8);
			ctx.shadowBlur = R * 0.5;
			ctx.beginPath();
			ctx.arc(cx, cy, R, 0, Math.PI * 2);
			ctx.fill();
			ctx.shadowBlur = 0;
			ctx.fillStyle = rgba(shade(pink, -0.6), 1);
			for (let i = 0; i < 7; i++) {
				const y = cy + R * (0.05 + i * 0.14), h = R * (0.02 + i * 0.012);
				ctx.fillRect(cx - R, y, R * 2, h);
			}
			ctx.restore();
			// Ground and grid.
			const ground = ctx.createLinearGradient(0, hz, 0, H);
			ground.addColorStop(0, "#12042a");
			ground.addColorStop(1, "#050010");
			ctx.fillStyle = ground;
			ctx.fillRect(0, hz, W, H - hz);
			ctx.strokeStyle = rgba(col, 0.55);
			ctx.lineWidth = 1.5 * dpr;
			ctx.shadowColor = rgba(col, 0.9);
			ctx.shadowBlur = lowPower ? 0 : 8 * dpr;
			ctx.beginPath();
			const lines = Math.round(amountOf(10, 30));
			for (let i = -lines; i <= lines; i++) {
				ctx.moveTo(W / 2 + i * (W / lines) * 0.06, hz);
				ctx.lineTo(W / 2 + i * (W / lines) * 1.6, H);
			}
			for (let i = 0; i < 14; i++) {
				const d = (i + 1 - this.z) / 14; // 0 = horizon, 1 = near
				const y = hz + (H - hz) * d * d;
				ctx.moveTo(0, y);
				ctx.lineTo(W, y);
			}
			ctx.stroke();
			ctx.shadowBlur = 0;
			// Haze over the far grid, so it fades into the horizon.
			const haze = ctx.createLinearGradient(0, hz, 0, hz + (H - hz) * 0.5);
			haze.addColorStop(0, "rgba(18,4,42,0.9)");
			haze.addColorStop(1, "rgba(18,4,42,0)");
			ctx.fillStyle = haze;
			ctx.fillRect(0, hz, W, H - hz);
			ctx.fillStyle = rgba(col, 1);
			ctx.fillRect(0, hz - dpr, W, 2 * dpr);
		},
	};

	// ---------- Fireworks: rockets that burst into falling sparks ----------
	const fireworks = {
		rockets: [], sparks: [], wait: 0,
		reset() {
			this.rockets = [];
			this.sparks = [];
			this.wait = 0;
			ctx.fillStyle = "#04050a";
			ctx.fillRect(0, 0, W, H);
		},
		step(dt) {
			ctx.fillStyle = "rgba(4,5,10,0.22)";
			ctx.fillRect(0, 0, W, H);
			const col = hexToRgb(opts.color);
			const pace = speedOf(0.5, 1.6);
			this.wait -= dt;
			if (this.wait <= 0) {
				this.wait = rand(0.3, 1.2) / amountOf(0.5, 2.5);
				const hue = Math.random() < 0.5 ? col : `hsl(${rand(0, 360) | 0} 95% 62%)`;
				this.rockets.push({ x: rand(W * 0.15, W * 0.85), y: H, vy: -rand(0.75, 1.05) * H * pace, top: rand(H * 0.12, H * 0.45), c: hue });
			}
			const g = H * 0.35 * pace;
			ctx.globalCompositeOperation = "lighter";
			for (let i = this.rockets.length - 1; i >= 0; i--) {
				const r = this.rockets[i];
				r.y += r.vy * dt;
				r.vy += g * dt * 0.6;
				ctx.fillStyle = "rgba(255,230,200,0.9)";
				ctx.fillRect(r.x - dpr, r.y, 2 * dpr, 6 * dpr);
				if (r.y <= r.top || r.vy >= 0) {
					this.rockets.splice(i, 1);
					const n = lowPower ? 50 : 90, sp = rand(0.18, 0.3) * H * pace;
					for (let k = 0; k < n; k++) {
						const a = (k / n) * Math.PI * 2, v = sp * rand(0.4, 1);
						this.sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.9, 1.6), c: r.c });
					}
				}
			}
			for (let i = this.sparks.length - 1; i >= 0; i--) {
				const s = this.sparks[i];
				s.life -= dt;
				if (s.life <= 0) { this.sparks.splice(i, 1); continue; }
				s.vx *= 1 - dt * 1.2;
				s.vy = s.vy * (1 - dt * 1.2) + g * dt * 0.5;
				s.x += s.vx * dt;
				s.y += s.vy * dt;
				ctx.globalAlpha = Math.min(1, s.life);
				ctx.fillStyle = typeof s.c === "string" ? s.c : rgba(shade(s.c, 0.3), 1);
				ctx.beginPath();
				ctx.arc(s.x, s.y, 1.6 * dpr, 0, Math.PI * 2);
				ctx.fill();
			}
			ctx.globalAlpha = 1;
			ctx.globalCompositeOperation = "source-over";
		},
	};

	const EFFECTS = { matrix, stars, aurora, constellation, waves, fireflies, blobs, synthwave, fireworks };

	function resize() {
		if (!canvas) return;
		dpr = Math.min(lowPower ? 1 : 1.5, devicePixelRatio || 1);
		// Aurora and the lava lamp are all soft gradients, so it can be drawn small and stretched.
		const scale = mode === "aurora" ? dpr * 0.35 : mode === "blobs" ? dpr * 0.5 : dpr;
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
