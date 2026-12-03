// Ad and tracker blocking. Requests to these hosts (and their subdomains) are answered
// locally with an empty response, so they never use a connection through the relay.
// Pages you navigate to directly are never blocked.
"use strict";

window.JetBlocklist = (() => {
	const HOSTS = [
		// Google ads & analytics
		"doubleclick.net", "googlesyndication.com", "googleadservices.com", "google-analytics.com",
		"googletagmanager.com", "googletagservices.com", "adservice.google.com", "pagead2.googlesyndication.com",
		"adtrafficquality.google", "app-measurement.com", "imasdk.googleapis.com",
		// Major ad exchanges / networks
		"adnxs.com", "adsrvr.org", "amazon-adsystem.com", "criteo.com", "criteo.net", "pubmatic.com",
		"rubiconproject.com", "openx.net", "casalemedia.com", "indexww.com", "smartadserver.com",
		"adform.net", "yieldmo.com", "sharethrough.com", "3lift.com", "triplelift.com", "teads.tv",
		"media.net", "bidswitch.net", "contextweb.com", "33across.com", "gumgum.com", "sovrn.com",
		"lijit.com", "advertising.com", "adroll.com", "outbrain.com", "taboola.com", "revcontent.com",
		"mgid.com", "zemanta.com", "moatads.com", "adsafeprotected.com", "doubleverify.com",
		"serving-sys.com", "quantserve.com", "quantcount.com", "scorecardresearch.com",
		"ads-twitter.com", "ads.linkedin.com", "ads.yahoo.com", "adsymptotic.com", "popads.net",
		"propellerads.com", "exoclick.com", "juicyads.com", "trafficjunky.net", "adcash.com",
		"zedo.com", "inmobi.com", "applovin.com", "unityads.unity3d.com", "vungle.com",
		// Trackers / session recorders
		"hotjar.com", "hotjar.io", "fullstory.com", "mouseflow.com", "crazyegg.com", "clarity.ms",
		"mixpanel.com", "segment.io", "segment.com", "amplitude.com", "heap.io", "heapanalytics.com",
		"newrelic.com", "nr-data.net", "chartbeat.com", "chartbeat.net", "parsely.com", "branch.io",
		"adjust.com", "appsflyer.com", "kochava.com", "omtrdc.net", "demdex.net", "everesttech.net",
		"krxd.net", "bluekai.com", "exelator.com", "agkn.com", "rlcdn.com", "tapad.com", "bounceexchange.com",
		"facebook.net/tr", "connect.facebook.net", "analytics.tiktok.com", "bat.bing.com", "sc-static.net",
		"ct.pinterest.com", "snap.licdn.com", "px.ads.linkedin.com", "static.ads-twitter.com",
	];
	const set = new Set(HOSTS.filter((h) => !h.includes("/")));

	function isBlocked(hostname) {
		hostname = hostname.toLowerCase();
		for (let h = hostname; h; ) {
			if (set.has(h)) return true;
			const i = h.indexOf(".");
			if (i < 0) break;
			h = h.slice(i + 1);
		}
		return false;
	}

	return { isBlocked, count: set.size };
})();
