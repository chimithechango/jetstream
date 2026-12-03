// Rainy-window background for the start page.
// Shader: "Rain" by Rocksdanister (https://github.com/rocksdanister/rain), based on
// "Heartfelt" by Martijn Steinrucken. CC BY-NC-SA 3.0, see rain/LICENSE.txt.
// This file is a small plain-WebGL host for that shader (no three.js needed).
"use strict";

window.RainBackground = (() => {
	const VERT = `
attribute vec2 a_pos;
varying vec2 vUv;
void main() {
	vUv = a_pos * 0.5 + 0.5;
	gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

	let gl, prog, canvas, tex, raf = 0, timer = 0, running = false;
	let start = performance.now();
	let texSize = [1920, 1080];
	const u = {};
	const opts = { intensity: 0.4, lightning: false, fps: 30 };

	function compile(type, src) {
		const s = gl.createShader(type);
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
		return s;
	}

	function resize() {
		const scale = Math.min(window.devicePixelRatio || 1, 1.5);
		const w = Math.floor(innerWidth * scale), h = Math.floor(innerHeight * scale);
		if (canvas.width !== w || canvas.height !== h) {
			canvas.width = w;
			canvas.height = h;
		}
		gl.viewport(0, 0, w, h);
	}

	function frame() {
		if (!running) return;
		resize();
		const t = (performance.now() - start) / 1000;
		gl.uniform1f(u.u_time, t);
		gl.uniform1f(u.u_intensity, opts.intensity);
		gl.uniform1i(u.u_lightning, opts.lightning ? 1 : 0);
		gl.uniform2f(u.u_resolution, canvas.width, canvas.height);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		timer = setTimeout(() => (raf = requestAnimationFrame(frame)), 1000 / opts.fps);
	}

	async function init(target, base) {
		canvas = target;
		gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
		if (!gl) throw new Error("WebGL unavailable");

		const [fragSrc, img] = await Promise.all([
			fetch(base + "rain/rain.frag").then((r) => r.text()),
			new Promise((res, rej) => {
				const i = new Image();
				i.onload = () => res(i);
				i.onerror = rej;
				i.src = base + "rain/background.webp";
			}),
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

		// The image isn't a power of two, so WebGL 1 needs clamping and no mipmaps.
		tex = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		texSize = [img.naturalWidth, img.naturalHeight];

		// Defaults from the original wallpaper.
		gl.uniform1i(u.u_tex0, 0);
		gl.uniform2f(u.u_tex0_resolution, texSize[0], texSize[1]);
		gl.uniform1f(u.u_speed, 0.25);
		gl.uniform1f(u.u_normal, 0.5);
		gl.uniform1f(u.u_brightness, 0.8);
		gl.uniform1f(u.u_blur_intensity, 0.5);
		gl.uniform1f(u.u_zoom, 2.61);
		gl.uniform1i(u.u_blur_iterations, 16);
		gl.uniform1i(u.u_panning, 0);
		gl.uniform1i(u.u_post_processing, 1);
		gl.uniform1i(u.u_texture_fill, 1);

		start = performance.now();
		document.addEventListener("visibilitychange", () => (document.hidden ? pause() : play()));
	}

	function play() {
		if (running || !gl || document.hidden) return;
		running = true;
		frame();
	}

	function pause() {
		running = false;
		clearTimeout(timer);
		cancelAnimationFrame(raf);
	}

	function set(next) {
		Object.assign(opts, next);
	}

	return { init, play, pause, set };
})();
