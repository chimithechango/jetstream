// Runs at the top of every page opened in a tab, so Jetstream can mute the tab and tell whether it's
// making sound (see "Tab sound" in app.js). Covers <audio>, <video>, new Audio() and Web Audio, which
// most games use. Pages can't see the frame around them, so app.js says when the tab is muted; a page
// opened in a tab that's already muted gets this script as sound.js?muted and starts silent.
"use strict";

(() => {
	if (window.__jetSound) return;

	let muted = /[?]muted/.test(document.currentScript?.src || "");

	// Players made with new Audio() never join the page, so they're remembered when they play.
	const players = new Set(); // of WeakRef
	const known = new WeakSet();
	const silenced = new WeakSet(); // muted by Jetstream, not by the page
	function track(el) {
		if (known.has(el)) return;
		known.add(el);
		players.add(new WeakRef(el));
	}
	function silence(el) {
		if (el.muted) return;
		el.muted = true;
		silenced.add(el);
	}
	const play = HTMLMediaElement.prototype.play;
	HTMLMediaElement.prototype.play = function () {
		track(this);
		if (muted) silence(this);
		return play.apply(this, arguments);
	};

	// Web Audio: whatever a page sends to the speakers goes through one volume knob first.
	const outs = new Map(); // context -> { gain, meter }
	const connect = AudioNode.prototype.connect, disconnect = AudioNode.prototype.disconnect;
	function outFor(ctx) {
		let out = outs.get(ctx);
		if (!out) {
			const gain = ctx.createGain(), meter = ctx.createAnalyser();
			meter.fftSize = 2048;
			connect.call(gain, ctx.destination);
			connect.call(gain, meter);
			gain.gain.value = muted ? 0 : 1;
			outs.set(ctx, (out = { gain, meter }));
			ctx.addEventListener("statechange", () => ctx.state === "closed" && outs.delete(ctx));
		}
		return out;
	}
	const isSpeakers = (node) => node instanceof AudioDestinationNode && !(node.context instanceof OfflineAudioContext);
	AudioNode.prototype.connect = function (to, ...rest) {
		if (!isSpeakers(to)) return connect.call(this, to, ...rest);
		connect.call(this, outFor(to.context).gain, ...rest);
		return to;
	};
	AudioNode.prototype.disconnect = function (to, ...rest) {
		if (!arguments.length) return disconnect.call(this);
		return disconnect.call(this, isSpeakers(to) && outs.has(to.context) ? outs.get(to.context).gain : to, ...rest);
	};

	const samples = new Float32Array(2048);
	window.__jetSound = {
		// Bring the page in line with the tab: called when the tab is muted or unmuted, and every second.
		sync(off) {
			muted = off;
			document.querySelectorAll("audio, video").forEach(track);
			for (const ref of players) {
				const el = ref.deref();
				if (!el) players.delete(ref);
				else if (off) silence(el);
				else if (silenced.delete(el)) el.muted = false;
			}
			for (const { gain } of outs.values()) if (gain.gain.value !== (off ? 0 : 1)) gain.gain.value = off ? 0 : 1;
		},
		audible() {
			for (const ref of players) {
				const el = ref.deref();
				// webkitAudioDecodedByteCount: 0 for a video without a sound track.
				if (el && !el.paused && !el.muted && el.volume && el.readyState > 2 && el.webkitAudioDecodedByteCount !== 0) return true;
			}
			for (const [ctx, { meter }] of outs) {
				if (ctx.state !== "running") continue;
				meter.getFloatTimeDomainData(samples);
				if (samples.some((v) => Math.abs(v) > 0.001)) return true;
			}
			return false;
		},
	};
})();
