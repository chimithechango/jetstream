// Ad and tracker blocking. Requests to these hosts (and their subdomains), and to a few
// well-known ad paths on any host, are answered locally with an empty response, so they never
// use a connection through the relay. Pages you navigate to directly are never blocked.
// lib/adhide.js hides the empty boxes ads leave behind.
"use strict";

window.JetBlocklist = (() => {
	const HOSTS = `
		# Google ads & analytics
		doubleclick.net googlesyndication.com googleadservices.com google-analytics.com
		googletagmanager.com googletagservices.com adservice.google.com adtrafficquality.google
		app-measurement.com imasdk.googleapis.com pagead2.googlesyndication.com
		securepubads.g.doubleclick.net fundingchoicesmessages.google.com 2mdn.net admob.com
		# Ad exchanges, networks and header bidding
		adnxs.com adsrvr.org amazon-adsystem.com aax.amazon-adsystem.com criteo.com criteo.net
		pubmatic.com rubiconproject.com openx.net casalemedia.com indexww.com smartadserver.com
		adform.net yieldmo.com sharethrough.com 3lift.com triplelift.com teads.tv teads.com
		media.net bidswitch.net contextweb.com 33across.com gumgum.com sovrn.com lijit.com
		advertising.com adroll.com outbrain.com outbrainimg.com taboola.com taboolasyndication.com
		revcontent.com mgid.com zemanta.com moatads.com moatpixel.com adsafeprotected.com
		doubleverify.com serving-sys.com quantserve.com quantcount.com scorecardresearch.com
		ads-twitter.com ads.linkedin.com ads.yahoo.com adsymptotic.com popads.net popcash.net
		propellerads.com exoclick.com exosrv.com juicyads.com trafficjunky.net trafficjunky.com
		adcash.com zedo.com inmobi.com applovin.com applvn.com unityads.unity3d.com vungle.com
		adcolony.com chartboost.com ironsrc.com supersonicads.com fyber.com tapjoy.com
		smaato.net mopub.com adsco.re adtelligent.com adkernel.com adxpremium.services
		districtm.io emxdgt.com rhythmone.com 1rx.io yieldlab.net yieldlove.com adition.com
		improvedigital.com 360yield.com richaudience.com seedtag.com onetag-sys.com
		smilewanted.com freewheel.tv fwmrm.net spotxchange.com spotx.tv springserve.com
		tremorhub.com unrulymedia.com connatix.com primis.tech vidazoo.com aniview.com
		ad.gt adlightning.com confiant-integrations.net clean.gg cleanmedianet.com
		adpushup.com ezoic.net ezodn.com ezojs.com mediavine.com adthrive.com raptive.com
		freestar.io pubfig.io kargo.com nativo.com sonobi.com undertone.com yieldmanager.com
		adtech.de adtechus.com atdmt.com atwola.com bidr.io bttrack.com clickagy.com
		admanmedia.com adsterra.com adsterratech.com hilltopads.net clickadu.com galaksion.com
		adspyglass.com a-ads.com bitmedia.io coinzilla.com cointraffic.io
		adskeeper.com adskeeper.co.uk lqm.io ad.plus pubnative.net
		buysellads.com carbonads.com carbonads.net servedby-buysellads.com
		yandexadexchange.net an.yandex.ru adfox.ru adriver.ru
		ads.reddit.com ads.pinterest.com ads.tiktok.com ads-api.tiktok.com
		analytics.yahoo.com gemini.yahoo.com adtech.yahooinc.com
		# Trackers, analytics and session recorders
		hotjar.com hotjar.io fullstory.com mouseflow.com crazyegg.com clarity.ms
		mixpanel.com segment.io segment.com amplitude.com heap.io heapanalytics.com
		nr-data.net js-agent.newrelic.com bam.nr-data.net chartbeat.com chartbeat.net
		parsely.com branch.io adjust.com appsflyer.com kochava.com omtrdc.net
		demdex.net everesttech.net krxd.net bluekai.com exelator.com agkn.com rlcdn.com
		tapad.com bounceexchange.com bouncex.net connect.facebook.net analytics.tiktok.com
		bat.bing.com sc-static.net tr.snapchat.com ct.pinterest.com snap.licdn.com
		px.ads.linkedin.com static.ads-twitter.com analytics.twitter.com
		static.cloudflareinsights.com plausible.io stats.wp.com pixel.wp.com
		matomo.cloud mxpnl.com mxpnl.net
		kissmetrics.com luckyorange.com luckyorange.net
		inspectlet.com smartlook.com logrocket.io lr-ingest.io lr-in.com
		sessioncam.com quantummetric.com contentsquare.net decibelinsight.net glassbox.com
		go-mpulse.net akstat.io mpstat.us comscore.com imrworldwide.com
		addthis.com addthisedge.com sharethis.com po.st
		id5-sync.com liadm.com crwdcntrl.net
		zeotap.com permutive.com permutive.app
		cdn.permutive.com ensighten.com
		dotomi.com dtscout.com eyeota.net
		mathtag.com mookie1.com rfihub.com simpli.fi steelhousemedia.com
		turn.com w55c.net zenaps.com adsafety.net
		onesignal.com pushwoosh.com pushcrew.com
		# Pop-ups, cryptominers and malvertising
		coinhive.com coin-hive.com authedmine.com crypto-loot.com jsecoin.com
		minero.cc webminepool.com monerominer.rocks
		popunder.net popmyads.com poptm.com onclickads.net onclkds.com
		adf.ly adfly.com shorte.st linkbucks.com
	`
		.replace(/#.*/g, "") // comments
		.split(/\s+/)
		.filter(Boolean);
	const set = new Set(HOSTS);

	// Ad paths that show up on many sites' own domains.
	const PATHS = [
		/\/pagead\//i, // Google ads served from site domains
		/\/prebid[\w.-]*\.js/i, // header-bidding library
		/\/api\/stats\/ads\b/i, // YouTube ad reporting
		/\/ptracking\b/i, // YouTube ad tracking
		/\/pcs\/activeview\b/i, // ad viewability pings
		/\/gampad\/ads\b/i, // Google Ad Manager
		/\/ads\/ga-audiences\b/i,
		/[?&]ad_type=/i,
	];

	function hostBlocked(hostname) {
		hostname = hostname.toLowerCase();
		for (let h = hostname; h; ) {
			if (set.has(h)) return true;
			const i = h.indexOf(".");
			if (i < 0) break;
			h = h.slice(i + 1);
		}
		return false;
	}

	// `url` is a URL object.
	function isBlocked(url) {
		if (typeof url === "string") return hostBlocked(url); // older callers pass a host name
		if (hostBlocked(url.hostname)) return true;
		const rest = url.pathname + url.search;
		return PATHS.some((re) => re.test(rest));
	}

	return { isBlocked, hostBlocked, count: set.size + PATHS.length };
})();
