/*
 * Garbles the start page clock now and then, like a bad signal: it's normal, then at a random moment it
 * tears and its digits scramble, and a second later it snaps back.
 * Only for themes whose clock has "--garble: 1" (Cyberpunk, and your own themes with its clock). The looks
 * are in themes.css, under #clock-time[data-garble]. Off for people who ask their system for less motion.
 */
(() => {
	"use strict";
	const clock = document.getElementById("clock-time");
	if (!clock) return;
	const rand = (a, b) => a + Math.random() * (b - a);
	const wait = (ms) => new Promise((r) => setTimeout(r, ms));
	const still = matchMedia("(prefers-reduced-motion: reduce)");
	const on = () => !document.hidden && !still.matches && clock.offsetWidth > 0 && getComputedStyle(clock).getPropertyValue("--garble").trim() === "1";

	let real = "", mine = null; // the true time, and the scrambled one put in its place
	function digits(scramble) {
		const node = clock.firstChild;
		if (!node || node.nodeType !== 3) return;
		if (node.data !== mine) real = node.data; // the clock has moved on by itself
		const next = scramble ? real.replace(/\d/g, (d) => (Math.random() < 0.6 ? Math.floor(Math.random() * 10) : d)) : real;
		if (node.data !== next) node.data = next;
		mine = scramble ? next : null;
	}
	let last = 0;
	function look(k) {
		if (k) last = k, (clock.dataset.garble = k);
		else delete clock.dataset.garble;
	}
	const other = () => ((last + Math.floor(rand(0, 2))) % 3) + 1; // any of the three but the last one

	// One second in all: scrambled digits, then the true time in pieces, then a last flicker.
	const LENGTH = 1000;
	async function burst() {
		const start = performance.now();
		const left = (until) => start + until - performance.now();
		const hold = (ms, until) => wait(Math.max(0, Math.min(ms, left(until))));
		try {
			while (left(300) > 0 && on()) {
				look(Math.random() < 0.25 ? 0 : other());
				digits(true);
				await hold(rand(50, 90), 300);
			}
			digits(false);
			while (left(820) > 0 && on()) {
				look(other());
				await hold(rand(110, 260), 820);
			}
			look(0);
			await hold(70, LENGTH);
			look(other());
			digits(true);
			await hold(LENGTH, LENGTH);
		} finally {
			look(0);
			digits(false);
		}
	}
	(async () => {
		for (;;) {
			await wait(rand(3000, 10000));
			if (on()) await burst();
		}
	})();
})();
