// Clouds, Windy fog and Tunnel backgrounds for the start page: shaders from the weather app by
// Lively Wallpaper's author (see LICENSE.txt), drawn on one canvas by this small WebGL host.
//   LivelyShaders.init(canvas, base)  ·  .show(mode, opts)  ·  .pause()  ·  .setLowPower(on)
"use strict";

window.LivelyShaders = (() => {
	// How big each one is drawn, compared with the screen: [normal, Lite mode].
	const SCALE = { clouds: [0.3, 0.16], wind: [0.4, 0.22], tunnel: [1, 0.6] };
	const VERT = "attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }";
	let canvas, base, gl = null, mode = "", opts = {}, lowPower = false, wanted = false, running = false, raf = 0, timer = 0;
	let clock = 0, last = 0, imageUrl = "", shown = 0;
	const programs = {}, mouse = { x: 0, y: 0, tx: 0, ty: 0 };

	function compile(type, src) {
		const s = gl.createShader(type);
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
		return s;
	}
	const load = (name) => (programs[name] ||= fetch(base + "lively/" + name + ".frag").then((r) => r.text()).then((src) => {
		const p = gl.createProgram();
		gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT));
		gl.attachShader(p, compile(gl.FRAGMENT_SHADER, src));
		gl.bindAttribLocation(p, 0, "a");
		gl.linkProgram(p);
		if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
		const u = {};
		for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
			const n = gl.getActiveUniform(p, i).name;
			u[n] = gl.getUniformLocation(p, n);
		}
		return { p, u };
	}));
	function setImage(src) {
		if (imageUrl === src) return Promise.resolve();
		return new Promise((res, rej) => {
			const img = new Image();
			img.crossOrigin = "anonymous";
			img.onload = () => {
				gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
				gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
				imageUrl = src;
				res();
			};
			img.onerror = () => rej(new Error("Could not load image " + src));
			img.src = src;
		});
	}
	function init(target, baseUrl) {
		if (canvas) return;
		canvas = target;
		base = baseUrl;
		gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true, depth: false, powerPreference: "low-power" });
		if (!gl) return;
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
		gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
		addEventListener("pointermove", (e) => {
			mouse.tx = (e.clientX / innerWidth) * 2 - 1;
			mouse.ty = 1 - (e.clientY / innerHeight) * 2;
		}, { passive: true });
		// Hidden tab: stop drawing, and carry on afterwards if it was playing.
		document.addEventListener("visibilitychange", () => (document.hidden ? stop() : wanted && run()));
		addEventListener("resize", () => wanted && !running && run());
	}
	let current = null;
	function draw(now) {
		if (!running) return;
		const dt = Math.min(0.1, (now - last) / 1000);
		last = now;
		clock += dt * opts.speed;
		const k = 1 - Math.exp(-dt * 3); // the view follows the pointer softly
		mouse.x += (mouse.tx * opts.follow - mouse.x) * k;
		mouse.y += (mouse.ty * opts.follow - mouse.y) * k;

		const scale = SCALE[mode][lowPower ? 1 : 0] * (mode === "tunnel" ? Math.min(devicePixelRatio || 1, 1.5) : 1);
		const w = Math.max(1, Math.round(innerWidth * scale)), h = Math.max(1, Math.round(innerHeight * scale));
		if (canvas.width !== w || canvas.height !== h) (canvas.width = w), (canvas.height = h);
		gl.viewport(0, 0, w, h);
		const { p, u } = current;
		gl.useProgram(p);
		gl.uniform3f(u.u_Resolution, w, h, 1);
		gl.uniform1f(u.u_Time, clock);
		if (mode === "clouds") {
			gl.uniform2f(u.u_Mouse, 0.5 + mouse.x * 0.12, 0.5 + mouse.y * 0.06);
			gl.uniform1f(u.u_Speed, 0.25);
			gl.uniform1f(u.u_Scale, opts.scale);
			gl.uniform1i(u.u_Iterations, lowPower ? 3 : 5);
			gl.uniform1i(u.u_IsDayNightShift, opts.mood === "shift" ? 0 : 1);
			gl.uniform1i(u.u_IsDaytime, opts.mood === "bright" ? 1 : 0);
		} else if (mode === "wind") {
			gl.uniform1f(u.u_Speed, 5);
			gl.uniform1f(u.u_Amplitude, opts.amount);
			gl.uniform3fv(u.u_Color1, opts.color);
			gl.uniform3f(u.u_Color2, 0, 0, 0);
		} else {
			gl.uniform2f(u.u_Mouse, mouse.x, mouse.y);
			gl.uniform1f(u.u_Speed, 0.5);
			gl.uniform1i(u.u_IsSquare, opts.square ? 1 : 0);
			gl.uniform1i(u.u_Texture, 0);
		}
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		if (opts.still) return stop(); // "Reduce motion": one picture
		// 30 fps for the soft ones, every refresh for the tunnel, where steps would show.
		if (mode === "tunnel" && !lowPower) raf = requestAnimationFrame(draw);
		else timer = setTimeout(() => (raf = requestAnimationFrame(draw)), 1000 / 30 - 4);
	}
	function run() {
		if (running || !current || document.hidden) return;
		running = true;
		last = performance.now();
		raf = requestAnimationFrame(draw);
	}
	function stop() {
		running = false;
		clearTimeout(timer);
		cancelAnimationFrame(raf);
	}
	async function show(next, o) {
		if (!gl) throw new Error("WebGL unavailable");
		const turn = ++shown;
		wanted = true;
		const program = await load(next);
		if (next === "tunnel") await setImage(o.image);
		if (turn !== shown || !wanted) return; // changed while it loaded
		stop();
		mode = next;
		opts = o;
		current = program;
		run();
	}
	return {
		init, show,
		pause() { wanted = false; shown++; stop(); },
		setLowPower(on) { lowPower = !!on; },
		get running() { return running; },
	};
})();
