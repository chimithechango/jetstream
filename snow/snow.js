// "Snowy window" background for the start page: snow falling past a window, with the picture
// behind it. Shader: "Snowy Window" by Rocksdanister (https://github.com/rocksdanister/snow),
// a Lively Wallpaper wallpaper, based on Andrew Baldwin's Shadertoy. CC BY-NC-SA 3.0, see
// snow/LICENSE.txt. This file is a small plain-WebGL host for that shader (no three.js).
//   SnowWindow.init(canvas, base, { image, lowPower })  ·  .set(opts)  ·  .setImage(url)  ·  .play()  ·  .pause()
// Like the original, the canvas moves a little with the pointer (parallax).
"use strict";

window.SnowWindow = (() => {
	const VERT = `
attribute vec2 a_pos;
varying vec2 vUv;
void main() {
	vUv = a_pos * 0.5 + 0.5;
	gl_Position = vec4(a_pos, 0.0, 1.0);
}`;
	let gl, prog, canvas, raf = 0, timer = 0, running = false, wanted = false, lowPower = false, tex = null;
	let start = performance.now();
	const u = {};
	// layers: 0–200, depth, width, speed and blur as in the original's settings.
	const opts = { layers: 50, depth: 0.5, width: 0.3, speed: 0.6, blur: 0.3, color: [1, 1, 1], parallax: 1 };

	function compile(type, src) {
		const s = gl.createShader(type);
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
		return s;
	}
	// The shader runs every layer for every pixel, so it's drawn smaller and stretched.
	function resize() {
		const scale = Math.min(devicePixelRatio || 1, 1) * (lowPower ? 0.4 : 0.6);
		const w = Math.max(1, Math.floor(innerWidth * scale)), h = Math.max(1, Math.floor(innerHeight * scale));
		if (canvas.width === w && canvas.height === h) return;
		canvas.width = w;
		canvas.height = h;
		gl.viewport(0, 0, w, h);
		gl.uniform2f(u.u_resolution, w, h);
	}
	function frame(now) {
		if (!running) return;
		gl.uniform1f(u.u_time, ((now - start) / 1000) % 21600);
		gl.uniform1i(u.u_layers, Math.round(opts.layers * (lowPower ? 0.5 : 1)));
		gl.uniform1f(u.u_depth, opts.depth);
		gl.uniform1f(u.u_width, opts.width);
		gl.uniform1f(u.u_speed, opts.speed);
		gl.uniform1f(u.u_blur_intensity, opts.blur);
		gl.uniform3fv(u.u_flake, opts.color);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		timer = setTimeout(() => (raf = requestAnimationFrame(frame)), 1000 / 30 - 4); // 30 fps, like the original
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
	function upload(img) {
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.uniform2f(u.u_tex0_resolution, img.naturalWidth || img.width, img.naturalHeight || img.height);
	}
	function onMove(e) {
		if (!running || !opts.parallax) return;
		const x = (innerWidth / 2 - e.clientX) * opts.parallax / 90, y = (innerHeight / 2 - e.clientY) * opts.parallax / 90;
		canvas.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(1.06)`;
	}

	async function init(target, base, options = {}) {
		canvas = target;
		lowPower = !!options.lowPower;
		gl = canvas.getContext("webgl", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "low-power" });
		if (!gl) throw new Error("WebGL unavailable");
		const fallback = base + "rain/background.webp";
		const [fragSrc, img] = await Promise.all([
			fetch(base + "snow/snow.frag").then((r) => r.text()),
			loadImage(options.image || fallback).catch(() => loadImage(fallback)),
		]);
		prog = gl.createProgram();
		gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
		gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fragSrc));
		gl.linkProgram(prog);
		if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
		gl.useProgram(prog);
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
		const loc = gl.getAttribLocation(prog, "a_pos");
		gl.enableVertexAttribArray(loc);
		gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
		for (const n of ["u_time", "u_resolution", "u_tex0", "u_tex0_resolution", "u_layers", "u_depth", "u_width", "u_speed", "u_blur_intensity", "u_flake", "u_post_processing"]) {
			u[n] = gl.getUniformLocation(prog, n);
		}
		tex = gl.createTexture();
		upload(img);
		gl.uniform1i(u.u_tex0, 0);
		gl.uniform1i(u.u_post_processing, 1);
		resize();
		addEventListener("resize", resize);
		addEventListener("pointermove", onMove, { passive: true });
		// Hidden tab: stop drawing, and carry on afterwards if it was playing.
		document.addEventListener("visibilitychange", () => (document.hidden ? stop() : wanted && run()));
	}
	function run() {
		if (running || !gl || document.hidden) return;
		running = true;
		raf = requestAnimationFrame(frame);
	}
	function stop() {
		running = false;
		clearTimeout(timer);
		cancelAnimationFrame(raf);
	}
	function play() {
		wanted = true;
		run();
	}
	function pause() {
		wanted = false;
		stop();
	}
	return {
		init, play, pause,
		set(next) { Object.assign(opts, next); },
		async setImage(src) { if (gl) upload(await loadImage(src)); },
		setLowPower(on) { lowPower = !!on; if (gl) { canvas.width = 0; resize(); } },
		get ready() { return !!gl; },
	};
})();
