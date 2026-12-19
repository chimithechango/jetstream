/*
 * Garbles the start page clock now and then, like a bad signal: it's normal, then at a random moment it
 * tears and its digits scramble, stays broken up for a second or so, and snaps back.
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

	async function burst() {
		try {
			for (let i = Math.round(rand(4, 7)); i-- && on(); ) {
				look(Math.random() < 0.25 ? 0 : other());
				digits(true);
				await wait(rand(50, 100));
			}
			digits(false);
			for (let end = performance.now() + rand(700, 1900); performance.now() < end && on(); ) {
				look(other());
				await wait(rand(110, 380));
			}
			for (let i = 2; i-- && on(); ) {
				look(0);
				await wait(rand(50, 90));
				look(other());
				digits(true);
				await wait(rand(40, 80));
			}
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
