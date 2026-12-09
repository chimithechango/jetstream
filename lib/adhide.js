// Runs inside proxied pages when "Block ads and trackers" is on (see createFrame in app.js).
//
// The request blocker stops ads from downloading; this hides the empty boxes they leave behind,
// the "sponsored" results search engines and social sites put inline, and closable
// "Sign in with Google" pop-ups. On YouTube it also
// fast-forwards video ads and presses "Skip".
"use strict";

(() => {
	if (window.__jetAdHide) return;
	window.__jetAdHide = true;

	// The real address of this page, read back out of the proxied one.
	let host = "";
	try {
		const m = location.href.match(/\/~\/sj\/[^/]+\/[^/]+\/([^?#]*)/);
		host = new URL(decodeURIComponent(m ? m[1] : location.href)).hostname;
	} catch {}
	const on = (...domains) => domains.some((d) => host === d || host.endsWith("." + d));

	const generic = [
		// Google / ad-exchange slots used across the web
		"ins.adsbygoogle", "[id^='google_ads_iframe']", "[id^='div-gpt-ad']", "[id^='gpt-ad-']",
		"[data-google-query-id]", "[data-ad-slot]", "[data-ad-client]", "iframe[src*='doubleclick.net']",
		"iframe[id^='google_ads']", "amp-ad", "amp-embed[type='taboola']", "amp-sticky-ad",
		"[id^='taboola-']", ".trc_related_container", ".OUTBRAIN", "[data-widget-id^='outbrain']",
		"[id^='ezoic-pub-ad']", ".ezoic-ad", ".adthrive-ad", ".mv-ad-box", "[class^='adngin-']",
		".ad-slot", ".ad-unit", ".adunit", ".advertisement", ".ad-banner", ".banner-ad", ".sticky-ad",
		"[aria-label='Advertisement']", "[aria-label='advertisement']",
		// "Sign in with Google" pop-ups (Google One Tap) that sites show to logged-out visitors. They
		// only suggest signing in and can always be closed; this hides them like an annoyance filter.
		// Sign-ins a site actually requires are left alone.
		"#credential_picker_container", "#credential_picker_iframe", "iframe[src*='accounts.google.com/gsi/']",
	];
	const site = [];
	if (on("google.com")) site.push("#tads", "#tadsb", "#bottomads", "[data-text-ad]", ".commercial-unit-desktop-top", ".cu-container");
	if (on("bing.com")) site.push(".b_ad", ".b_adTop", ".b_adBottom", "li.b_adLastChild", ".sb_adTA");
	if (on("duckduckgo.com")) site.push("[data-testid='ad']", ".result--ad", "li[data-layout='ad']");
	if (on("search.brave.com")) site.push(".ad-result", "#ads-results");
	if (on("youtube.com")) {
		site.push(
			"ytd-ad-slot-renderer", "ytd-in-feed-ad-layout-renderer", "ytd-display-ad-renderer",
			"ytd-promoted-sparkles-web-renderer", "ytd-promoted-video-renderer", "ytd-banner-promo-renderer",
			"ytd-companion-slot-renderer", "ytd-player-legacy-desktop-watch-ads-renderer", "#masthead-ad",
			"#player-ads", ".ytd-merch-shelf-renderer", "ytd-statement-banner-renderer",
			"ytd-rich-item-renderer:has(> #content > ytd-ad-slot-renderer)",
			".ytp-ad-overlay-container", ".ytp-ad-image-overlay", ".ytp-featured-product",
		);
	}
	if (on("reddit.com")) site.push("shreddit-ad-post", "shreddit-comments-page-ad", "[data-testid='ad-post']", ".promotedlink");
	if (on("twitch.tv")) site.push("[data-test-selector='sad-overlay']", ".stream-display-ad__wrapper");
	if (on("x.com", "twitter.com")) site.push("[data-testid='placementTracking']");

	const css =
		`${[...generic, ...site].join(",\n")} { display: none !important; }\n` +
		// Some sites keep the page invisible until their (now blocked) A/B-test script loads.
		`.async-hide { opacity: 1 !important; }\n`;

	function addStyle() {
		const style = document.createElement("style");
		style.dataset.jetstream = "adhide";
		style.textContent = css;
		(document.head || document.documentElement).appendChild(style);
		return style;
	}
	let style = null;
	const ensure = () => {
		if (!style || !style.isConnected) style = addStyle();
	};
	if (document.documentElement) ensure();
	document.addEventListener("DOMContentLoaded", ensure);

	// YouTube video ads: play them at top speed, muted, and press Skip as soon as it shows up.
	if (on("youtube.com")) {
		setInterval(() => {
			const player = document.querySelector(".html5-video-player");
			if (!player) return;
			const skip = player.querySelector(".ytp-skip-ad-button, .ytp-ad-skip-button, .ytp-ad-skip-button-modern");
			skip?.click();
			const video = player.querySelector("video");
			if (!video) return;
			if (player.classList.contains("ad-showing")) {
				if (!video.__jetAd) video.__jetMuted = video.muted;
				video.muted = true;
				if (video.playbackRate < 16) video.playbackRate = 16;
				if (isFinite(video.duration) && video.duration > 0 && video.currentTime < video.duration - 0.1) {
					video.currentTime = video.duration - 0.1;
				}
				video.__jetAd = true;
			} else if (video.__jetAd) {
				// The real video: back to normal.
				video.__jetAd = false;
				video.playbackRate = 1;
				video.muted = !!video.__jetMuted;
			}
		}, 250);
	}
})();
