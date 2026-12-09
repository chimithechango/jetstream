// Rainy-window background for the start page.
// Shader: "Rain" by Rocksdanister (https://github.com/rocksdanister/rain), based on
// "Heartfelt" by Martijn Steinrucken. CC BY-NC-SA 3.0, see rain/LICENSE.txt.
// This file is a small plain-WebGL host for that shader (no three.js needed).
//
// Performance: the shader runs per pixel, so the canvas is rendered at a fraction of the
// screen resolution and stretched with CSS (the effect is soft, so this is hard to see).
// If frames take too long, quality steps down on its own (scale, then blur samples).
"use strict";

window.RainBackground = (() => {
	const VERT = `
attribute vec2 a_pos;
varying vec2 vUv;
void main() {
	vUv = a_pos * 0.5 + 0.5;
	gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

	// Quality steps, best first: [resolution scale, blur samples, fps].
	const LEVELS = [
		[0.75, 16, 30],
		[0.5, 12, 30],
		[0.4, 8, 24],
		[0.3, 6, 20],
	];

	let gl, prog, canvas, raf = 0, timer = 0, running = false;
	let start = performance.now();
	let level = 0;
	let lowPower = false;
	const u = {};
	// uncapped: draw on every screen refresh instead of at the level's fps (30 at best).
	const opts = { intensity: 0.4, lightning: false, speed: 0.25, zoom: 2.61, blur: 0.5, brightness: 0.8, uncapped: false };
	let tex = null;

	// Adaptive quality: average the time each frame really took vs. the target.
	let lastFrame = 0, slowFrames = 0, sampled = 0;

	function compile(type, src) {
		const s = gl.createShader(type);
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
		return s;
	}

	function applyLevel() {
		gl.uniform1i(u.u_blur_iterations, LEVELS[level][1]);
		resize(true);
	}

	function resize(force) {
		const scale = Math.min(window.devicePixelRatio || 1, 1) * LEVELS[level][0];
		const w = Math.max(1, Math.floor(innerWidth * scale));
		const h = Math.max(1, Math.floor(innerHeight * scale));
		if (force || canvas.width !== w || canvas.height !== h) {
			canvas.width = w;
			canvas.height = h;
			gl.viewport(0, 0, w, h);
			gl.uniform2f(u.u_resolution, w, h);
		}
	}

	function frame(now) {
		if (!running) return;
		// Uncapped, frames are judged against 60 fps for the slow-device check.
		const fps = opts.uncapped ? 60 : LEVELS[level][2];
		const target = 1000 / fps;

		// Step quality down when frames keep arriving late (slow GPU, e.g. Chromebooks).
		if (lastFrame) {
			const took = now - lastFrame;
			sampled++;
			if (took > target * 1.6) slowFrames++;
			if (sampled >= fps * 2) {
				if (slowFrames > sampled * 0.4 && level < LEVELS.length - 1) {
					level++;
					applyLevel();
				}
				sampled = slowFrames = 0;
			}
		}
		lastFrame = now;

		gl.uniform1f(u.u_time, (now - start) / 1000);
		gl.uniform1f(u.u_intensity, opts.intensity);
		gl.uniform1i(u.u_lightning, opts.lightning ? 1 : 0);
		gl.uniform1f(u.u_speed, opts.speed);
		gl.uniform1f(u.u_zoom, opts.zoom);
		gl.uniform1f(u.u_blur_intensity, opts.blur);
		gl.uniform1f(u.u_brightness, opts.brightness);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		if (opts.uncapped) raf = requestAnimationFrame(frame);
		else timer = setTimeout(() => (raf = requestAnimationFrame(frame)), Math.max(0, target - 4));
	}

	async function init(target, base, options = {}) {
		canvas = target;
		lowPower = !!options.lowPower;
		level = lowPower ? 2 : 0;
		gl = canvas.getContext("webgl", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "low-power" });
		if (!gl) throw new Error("WebGL unavailable");

		const [fragSrc, img] = await Promise.all([
			fetch(base + "rain/rain.frag").then((r) => r.text()),
			loadImage(options.image || base + "rain/background.webp").catch(() => loadImage(base + "rain/background.webp")),
		]);

		prog = gl.createProgram();
		gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
		gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fragSrc));
		gl.linkProgram(prog);
		if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
		gl.useProgram(prog);

		// One triangle that covers the whole screen.
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
		const loc = gl.getAttribLocation(prog, "a_pos");
		gl.enableVertexAttribArray(loc);
		gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

		for (const name of ["u_tex0", "u_tex0_resolution", "u_time", "u_resolution", "u_speed", "u_intensity",
			"u_normal", "u_brightness", "u_blur_intensity", "u_zoom", "u_blur_iterations", "u_panning",
			"u_post_processing", "u_lightning", "u_texture_fill"]) {
			u[name] = gl.getUniformLocation(prog, name);
		}

		tex = gl.createTexture();
		uploadTexture(img);

		// Defaults from the original wallpaper.
		gl.uniform1i(u.u_tex0, 0);
		gl.uniform1f(u.u_normal, 0.5);
		gl.uniform1i(u.u_panning, 0);
		gl.uniform1i(u.u_post_processing, 1);
		gl.uniform1i(u.u_texture_fill, 1);
		applyLevel();

		start = performance.now();
		window.addEventListener("resize", () => resize(false));
		document.addEventListener("visibilitychange", () => (document.hidden ? pause() : play()));
	}

	function play() {
		if (running || !gl || document.hidden) return;
		running = true;
		lastFrame = 0;
		sampled = slowFrames = 0;
		raf = requestAnimationFrame(frame);
	}

	function pause() {
		running = false;
		clearTimeout(timer);
		cancelAnimationFrame(raf);
	}

	function set(next) {
		Object.assign(opts, next);
	}

	function loadImage(src) {
		return new Promise((res, rej) => {
			const i = new Image();
			i.crossOrigin = "anonymous";
			i.onload = () => res(i);
			i.onerror = () => rej(new Error("Could not load image " + src));
			i.src = src;
		});
	}

	// The image isn't a power of two, so WebGL 1 needs clamping and no mipmaps.
	function uploadTexture(img) {
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.uniform2f(u.u_tex0_resolution, img.naturalWidth || img.width, img.naturalHeight || img.height);
	}

	// Change the picture behind the rain (any same-origin, data: or blob: URL).
	async function setImage(src) {
		if (!gl) return;
		uploadTexture(await loadImage(src));
	}

	// Switch between the normal and low-power starting quality.
	function setLowPower(on) {
		lowPower = on;
		level = on ? 2 : 0;
		if (gl) applyLevel();
	}

	return { init, play, pause, set, setImage, setLowPower, get level() { return level; }, get ready() { return !!gl; } };
})();
