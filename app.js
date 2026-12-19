"use strict";

// Folder the site is served from: "/" locally, "/<repo>/" on a GitHub Pages project site.
const BASE = new URL("./", location.href).pathname;
const VERSION = "1.3.0";

const DEFAULTS = {
	// General
	search: "duckduckgo",
	customSearch: "",
	lang: "auto",
	restoreTabs: false,
	autoIslands: true, // links opened in a new tab share an island with the page they came from
	saveHistory: true,
	suggestions: true, // suggest open tabs, shortcuts and history while typing an address
	shortcutsNewTab: false,
	confirmLeave: false,
	// YouTube addresses open on this front-end instead ("" = open YouTube itself); see youtubeAlt.
	ytFrontend: "https://inv.nadeko.net",
	// Appearance
	theme: "jetstream", // see THEMES; colours in themes.css
	layout: "floating", // floating | classic | compact | bottom | sidebar
	accent: "#8cc4ff",
	background: "rain", // rain | image | color | snow | none, or an effect in FX_MODES (lib/fx.js)
	bgImage: "", // "" = built-in photo, "upload" = file saved in IndexedDB, "builtin:name" = backgrounds/name.webp, or an image URL
	bgImageOwn: "", // your own bgImage, kept while a theme shows its picture
	bgColor1: "#24344d",
	bgColor2: "#0f1218",
	bgGradient: true, // false: a solid background in the first colour
	pageGlow: true, // the accent glow behind the built-in pages (Settings, History, Games, AI)
	iconShine: true, // the highlight on a colour tab icon
	cloakIconColor: "", // the colour a colour tab icon was made from, so it can be redrawn
	bgDim: 0,
	rainAmount: 40,
	rainSpeed: 25,
	rainSize: 50,
	rainBlur: 50,
	lightning: false,
	rainUncapped: false, // true: the rain draws on every screen refresh instead of at most 30 fps
	// Matrix background (lib/fx.js)
	matrixColor: "#39ff14",
	matrixRainbow: false,
	matrixSpeed: 50,
	matrixSize: 18, // glyph size in pixels
	matrixDensity: 70, // share of columns that fall
	matrixTrail: 60, // how long each column's tail stays visible
	matrixChars: "katakana", // katakana | binary | hex | latin | symbols | custom
	matrixCustom: "JETSTREAM",
	matrixGlow: true,
	// Snow (vendor/snowflakes, github.com/hcodes/snowflakes)
	snowBackdrop: "picture", // picture | color: what's behind the snow
	snowColor: "#ffffff",
	snowAmount: 50,
	snowSpeed: 40,
	snowSize: 45,
	snowWind: true,
	snowRotation: true,
	// Starfield, Aurora and Constellation (lib/fx.js)
	fxUseAccent: true, // colour the effect with the accent colour
	fxColor: "#8cc4ff",
	fxSpeed: 50,
	fxAmount: 50,
	// Parallax (lib/parallax-bg.js, using Parallax.js)
	parallaxScene: "mountains", // mountains | city | space | pentagons | picture
	parallaxAmount: 50,
	parallaxInvert: false,
	// Fluid (vendor/fluid, from Lively's "Fluids")
	fluidAuto: 50, // how often it splashes on its own
	fluidSize: 40, // splash size
	fluidFade: 30, // how quickly colour fades
	fluidBloom: true,
	// Snowy window (snow/, Lively's "Snowy Window"); the flakes use snowColor
	swAmount: 25,
	swSpeed: 30,
	swBlur: 30,
	swParallax: true,
	// Clouds, Windy fog and Tunnel (lively/) and Jellyfish (vendor/medusae)
	lvSpeed: 50,
	lvFollow: true, // the view follows the pointer
	cloudMood: "shift", // shift | bright | dark
	cloudSize: 50,
	fogAmount: 50,
	fogColor: "#a9b8c8",
	tunnelSquare: false,
	jellySize: 50,
	jellyTurn: true,
	jellySide: true, // beside the search box on wide screens; false: in the middle
	lowercase: true, // the interface in lowercase (what you type, addresses and history keep their case)
	font: "theme", // interface font: "theme" (the theme's own), an id in lib/fonts.js, or "custom"
	clockFont: "theme", // the start page clock, same values
	customFont: "", // a Google Fonts family name, for "custom"
	fontScale: 100, // text size on the toolbar, start page and built-in pages, 85-125%
	showRecent: true, // "Jump back in": recently visited sites on the start page
	showClock: true,
	clock24: false,
	showSeconds: false,
	showGreeting: true,
	showDate: true,
	showShortcuts: true,
	liquidGlass: true, // iOS-style glass (skipped in Lite mode)
	dock: "right", // side dock with Jetstream's pages: right | left | off
	glassEngine: "svg", // "svg": Jetstream's own (Chromium only); "webgl": Liquid Glass UI (WebGL2)
	glass: true, // frosted blur behind panels when liquid glass is off
	// Performance
	performance: "auto", // auto | fast | quality
	cacheResources: true,
	adblock: true,
	fastScripts: true,
	preconnect: true,
	connections: "high", // normal | high
	// Privacy
	cloakTitle: "",
	cloakIcon: "",
	autoBlank: false,
	blankLeave: true,
	leaveMode: "blank", // what the original tab does: "blank" (close or turn blank) | "redirect" (the old way)
	leaveUrl: "https://www.google.com", // where "redirect" sends it
	panicKey: "",
	panicUrl: "https://www.google.com",
	// Connection
	wisp: "", // empty = the first working server in WISP_SERVERS
	transport: "libcurl",
};

// Public Wisp servers, in order of preference. On startup all are tried at once and the
// first one in this list that answers is used, so one being down doesn't break the proxy.
// Each was checked to load pages; the city is where sites see your visits coming from.
const VPN_SERVERS = [
	{ url: "wss://wisp.mercurywork.shop/", name: "Mercury Workshop", city: "San Jose", country: "US" },
	{ url: "wss://anura.pro/", name: "Anura", city: "San Jose", country: "US" },
	{ url: "wss://terbiumon.top/wisp/", name: "Terbium", city: "Reston", country: "US" },
	{ url: "wss://definitelyscience.com/wisp/", name: "Definitely Science", city: "Miami", country: "US" },
	{ url: "wss://lunaar.org/wisp/", name: "Lunaar", city: "Seattle", country: "US" },
	{ url: "wss://daydreamx.pro/wisp/", name: "DayDreamX", city: "Beauharnois", country: "CA" },
	{ url: "wss://petezahgames.com/wisp/", name: "PeteZah", city: "Montreal", country: "CA" },
];
const WISP_SERVERS = VPN_SERVERS.map((s) => s.url);

// Chromebooks and other low-end devices get the lighter start page by default.
const LOW_END_DEVICE =
	/\bCrOS\b/.test(navigator.userAgent) ||
	(navigator.hardwareConcurrency || 8) <= 4 ||
	(navigator.deviceMemory || 8) <= 4;
const isLite = () => settings.performance === "fast" || (settings.performance === "auto" && LOW_END_DEVICE);

// Servers each search engine's results page loads from. Connecting to them ahead of time
// (TLS through the Wisp relay costs several round trips) makes the first search much faster.
const ENGINE_HOSTS = {
	duckduckgo: ["duckduckgo.com", "links.duckduckgo.com", "external-content.duckduckgo.com", "improving.duckduckgo.com"],
	google: ["www.google.com", "www.gstatic.com", "ssl.gstatic.com", "encrypted-tbn0.gstatic.com"],
	bing: ["www.bing.com", "th.bing.com", "r.bing.com"],
	brave: ["search.brave.com", "cdn.search.brave.com", "imgs.search.brave.com"],
};

const DEFAULT_SHORTCUTS = [
	{ name: "Google", url: "https://www.google.com" },
	{ name: "YouTube", url: "https://www.youtube.com" },
	{ name: "Wikipedia", url: "https://en.wikipedia.org" },
	{ name: "Reddit", url: "https://www.reddit.com" },
	{ name: "GitHub", url: "https://github.com" },
	{ name: "Discord", url: "https://discord.com/app" },
	{ name: "Spotify", url: "https://open.spotify.com" },
	{ name: "Twitch", url: "https://www.twitch.tv" },
	{ name: "Duck.ai", url: "https://duck.ai" },
];

// Pages built into Jetstream, opened as tabs at jetstream://<name>.
const INTERNAL_PAGES = {
	settings: { title: "Settings", file: "pages/settings.html", icon: "gear" },
	history: { title: "History", file: "pages/history.html", icon: "clock" },
	themes: { title: "Themes", file: "pages/themes.html", icon: "palette" },
	games: { title: "Games", file: "pages/games.html", icon: "gamepad" },
	emulators: { title: "Emulators", file: "pages/emulators.html", icon: "joystick" },
	ai: { title: "AI", file: "pages/ai.html", icon: "sparkle" },
	chat: { title: "Chat", file: "pages/chat.html", icon: "chat" },
	source: { title: "Page source", file: "pages/source.html", icon: "code" },
};

// ---------- Themes ----------
// Each theme sets colours and fonts (themes.css), accent and background; the layout is a separate setting and
// stays as it is. Everything a theme sets can still be changed afterwards. "preview" colours draw its card on the Themes page.
const THEMES = [
	{ id: "jetstream", name: "[jetstream]", desc: "Floating glass over the rain", tone: "dark", accent: "#8cc4ff", background: "rain", glass: true, liquidGlass: true, preview: ["#1d2a3a", "rgba(16,19,26,.8)", "#8cc4ff", "#e8edf4"] },
	{ id: "classic", name: "Classic", desc: "A plain desktop browser", tone: "dark", accent: "#8ab4f8", background: "color", bgColor1: "#2b2c30", bgColor2: "#1b1c1f", glass: false, liquidGlass: false, preview: ["#2b2c30", "#35363a", "#8ab4f8", "#e8eaed"] },
	{ id: "daylight", name: "Daylight", desc: "Bright, light and airy", tone: "light", accent: "#2563eb", background: "color", bgColor1: "#dbe7fb", bgColor2: "#f4f7fc", glass: true, liquidGlass: false, preview: ["#e6eefb", "#ffffff", "#2563eb", "#0f172a"] },
	{ id: "midnight", name: "Midnight", desc: "True black, nothing extra", tone: "dark", accent: "#ffffff", background: "none", glass: false, liquidGlass: false, preview: ["#000000", "#0d0d0d", "#ffffff", "#f5f5f5"] },
	{ id: "terminal", name: "Terminal", desc: "Green text, square corners", tone: "dark", accent: "#39ff14", background: "color", bgColor1: "#04140a", bgColor2: "#000000", glass: false, liquidGlass: false, preview: ["#020a04", "#000000", "#39ff14", "#39ff14"] },
	{ id: "neon", name: "Neon", desc: "Synthwave pink and cyan", tone: "dark", accent: "#ff3ea5", background: "color", bgColor1: "#2b0a4a", bgColor2: "#0b0221", glass: true, liquidGlass: false, preview: ["#2b0a4a", "#1a0633", "#ff3ea5", "#00e5ff"] },
	{ id: "sunset", name: "Sunset", desc: "Warm coral-to-plum glass", tone: "dark", accent: "#ffb36b", background: "color", bgColor1: "#f0765d", bgColor2: "#3b1d4f", glass: true, liquidGlass: false, preview: ["#c4566a", "#3c1628", "#ffb36b", "#fff3ea"] },
	{ id: "ocean", name: "Ocean", desc: "Deep teal liquid glass", tone: "dark", accent: "#5eead4", background: "color", bgColor1: "#0b3d4f", bgColor2: "#05161d", glass: true, liquidGlass: true, preview: ["#0b3d4f", "#06283a", "#5eead4", "#e6fffb"] },
	{ id: "forest", name: "Forest", desc: "Mossy greens and soft glass", tone: "dark", accent: "#9ae6b4", background: "color", bgColor1: "#1d4d36", bgColor2: "#0a1a12", glass: true, liquidGlass: false, preview: ["#1d4d36", "#102418", "#9ae6b4", "#eefbf1"] },
	{ id: "paper", name: "Paper", desc: "Cream pages and a serif font", tone: "light", accent: "#b5651d", background: "color", bgColor1: "#efe7d6", bgColor2: "#e3d6bc", glass: false, liquidGlass: false, preview: ["#efe7d6", "#f7f1e3", "#b5651d", "#2d2a26"] },
	{ id: "retro", name: "Retro", desc: "A 90s desktop with grey bevels", tone: "light", accent: "#000080", background: "color", bgColor1: "#008080", bgColor2: "#008080", glass: false, liquidGlass: false, preview: ["#008080", "#c0c0c0", "#000080", "#000000"] },
	{ id: "matrix", name: "Matrix", desc: "Falling green code", tone: "dark", accent: "#39ff14", background: "matrix", glass: true, liquidGlass: false, preview: ["#000000", "rgba(0,20,6,.85)", "#39ff14", "#d7ffd0"] },
	{ id: "arctic", name: "Arctic", desc: "Cool blue-grey, like polar night", tone: "dark", accent: "#88c0d0", background: "color", bgColor1: "#3b4252", bgColor2: "#1d222b", glass: true, liquidGlass: false, preview: ["#3b4252", "#2b313c", "#88c0d0", "#e5ecf4"] },
	{ id: "twilight", name: "Twilight", desc: "Deep purple dusk", tone: "dark", accent: "#c4a1ff", background: "color", bgColor1: "#2a1b4a", bgColor2: "#0e0a1c", glass: true, liquidGlass: false, preview: ["#2a1b4a", "#1f1636", "#c4a1ff", "#f1eaff"] },
	{ id: "espresso", name: "Espresso", desc: "Warm coffee browns", tone: "dark", accent: "#e0a96d", background: "color", bgColor1: "#3b2a20", bgColor2: "#17100c", glass: true, liquidGlass: false, preview: ["#3b2a20", "#2a1e17", "#e0a96d", "#f6ece2"] },
	{ id: "crimson", name: "Crimson", desc: "Black and deep red", tone: "dark", accent: "#ff4d5e", background: "color", bgColor1: "#3a0b12", bgColor2: "#0d0406", glass: true, liquidGlass: false, preview: ["#3a0b12", "#1f0a0e", "#ff4d5e", "#ffecee"] },
	{ id: "solar", name: "Solar", desc: "Gold on charcoal", tone: "dark", accent: "#fbbf24", background: "color", bgColor1: "#2b2b2b", bgColor2: "#0f0f0f", glass: true, liquidGlass: false, preview: ["#2b2b2b", "#1e1e1e", "#fbbf24", "#fdf6e3"] },
	{ id: "mint", name: "Mint", desc: "Fresh light greens", tone: "light", accent: "#0f9d76", background: "color", bgColor1: "#d4f3e6", bgColor2: "#f3fbf7", glass: true, liquidGlass: false, preview: ["#d4f3e6", "#ffffff", "#0f9d76", "#0d2e24"] },
	{ id: "lavender", name: "Lavender", desc: "Soft light violet", tone: "light", accent: "#7c5cff", background: "color", bgColor1: "#e4ddff", bgColor2: "#f7f5ff", glass: true, liquidGlass: false, preview: ["#e4ddff", "#ffffff", "#7c5cff", "#221a40"] },
	{ id: "winter", name: "Winter", desc: "Snow falling on a frosty night", tone: "dark", accent: "#bfe3ff", background: "snow", bgColor1: "#2b3d5c", bgColor2: "#0c1424", glass: true, liquidGlass: false, preview: ["#2b3d5c", "#172338", "#bfe3ff", "#eef6ff"] },
	{ id: "pixel", name: "Pixel", desc: "8-bit blocks and hard shadows", tone: "dark", accent: "#5ec8ff", background: "rain", glass: false, liquidGlass: false, preview: ["#14213d", "#0b1324", "#5ec8ff", "#f4f8ff"] },
	{ id: "gameboy", name: "Game Boy", desc: "Four shades of green", tone: "light", accent: "#306230", background: "color", bgColor1: "#9bbc0f", bgColor2: "#8bac0f", glass: false, liquidGlass: false, preview: ["#9bbc0f", "#8bac0f", "#306230", "#0f380f"], extra: { bgGradient: false } },
	{ id: "vaporwave", name: "Vaporwave", desc: "Sunset grid, pink and cyan", tone: "dark", accent: "#ff71ce", background: "synthwave", glass: true, liquidGlass: false, preview: ["#2d0b4e", "#1a0633", "#ff71ce", "#01cdfe"], extra: { fxUseAccent: false, fxColor: "#01cdfe", fxSpeed: 45, fxAmount: 50 } },
	{ id: "cyberpunk", name: "Cyberpunk", desc: "Yellow on black, sharp edges", tone: "dark", accent: "#fcee0a", background: "image", glass: false, liquidGlass: false, preview: ["#000 url(../backgrounds/cyberpunk.webp) center / cover", "#111111", "#fcee0a", "#00f0ff"], extra: { bgImage: "builtin:cyberpunk" } },
	{ id: "firstlight", name: "007 First Light", desc: "Gold on black, licence to browse", tone: "dark", accent: "#e3c27a", background: "image", glass: true, liquidGlass: false, preview: ["#0b0a08 url(../backgrounds/firstlight.webp) center / cover", "#14110c", "#e3c27a", "#fff6e0"], extra: { bgImage: "builtin:firstlight" } },
	{ id: "hitman", name: "Hitman", desc: "Black suit, red tie, barcode clock", tone: "dark", accent: "#e0202c", background: "image", glass: true, liquidGlass: false, preview: ["#0b0c0e url(../backgrounds/hitman.webp) 70% 12% / 150%", "#0b0c0e", "#e0202c", "#f4f4f5"], extra: { bgImage: "builtin:hitman" } },
	{ id: "gta6", name: "GTA VI", desc: "Vice City sunset, pink and orange", tone: "dark", accent: "#ff6fa5", background: "image", glass: true, liquidGlass: false, preview: ["#2a1030 url(../backgrounds/gta6.webp) center / cover", "#2a1030", "#ff6fa5", "#fff1ea"], extra: { bgImage: "builtin:gta6" } },
	{ id: "halflife", name: "Half-Life", desc: "City 17 haze, HUD-orange clock", tone: "dark", accent: "#ffa62b", background: "image", glass: true, liquidGlass: false, preview: ["#1a1713 url(../backgrounds/halflife.webp) 40% 0 / 150%", "#1a1713", "#ffa62b", "#f3ece0"], extra: { bgImage: "builtin:halflife" } },
	{ id: "portal", name: "Portal", desc: "Overgrown Aperture, blue and orange", tone: "dark", accent: "#45b4ff", background: "image", glass: true, liquidGlass: false, preview: ["#0e1317 url(../backgrounds/portal.webp) 62% 40% / 160%", "#0e1317", "#45b4ff", "#ff9a2e"], extra: { bgImage: "builtin:portal" } },
	{ id: "doom", name: "Doom", desc: "Hellfire red, molten logo-style clock", tone: "dark", accent: "#ff5a1f", background: "image", glass: true, liquidGlass: false, preview: ["#1c0503 url(../backgrounds/doom.webp) 52% 60% / 230%", "#1c0503", "#ff5a1f", "#ffc23d"], extra: { bgImage: "builtin:doom" } },
	{ id: "minecraft", name: "Minecraft", desc: "Savanna sunrise, blocky buttons, pixel font", tone: "dark", accent: "#7ccf4a", background: "image", glass: true, liquidGlass: false, preview: ["#1d1f1a url(../backgrounds/minecraft.webp) 55% 50% / 130%", "#1d1f1a", "#7ccf4a", "#ffff55"], extra: { bgImage: "builtin:minecraft" } },
	{ id: "mw4", name: "Modern Warfare 4", desc: "Black and gold, two pictures in turn", tone: "dark", accent: "#e8c02c", background: "image", glass: true, liquidGlass: false, preview: ["#0a0907 url(../backgrounds/mw4mask.webp) 50% 35% / 165%", "#0a0907", "#e8c02c", "#f3f1ea"], extra: { bgImage: "builtin:mw4" } },
	{ id: "deathstranding", name: "Death Stranding", desc: "Cold river light, thin type, cargo yellow", tone: "dark", accent: "#9fd8ee", background: "image", glass: true, liquidGlass: false, preview: ["#0d1318 url(../backgrounds/deathstranding.webp) 62% 70% / 170%", "#0d1318", "#9fd8ee", "#f2c530"], extra: { bgImage: "builtin:deathstranding" } },
	{ id: "rdr2", name: "Red Dead Redemption 2", desc: "Dusk on the trail, worn print lettering", tone: "dark", accent: "#f0604f", background: "image", glass: true, liquidGlass: false, preview: ["#1c1012 url(../backgrounds/rdr2.webp) 48% 72% / 190%", "#1c1012", "#d3201f", "#f7ead6"], extra: { bgImage: "builtin:rdr2" } },
	{ id: "borderlands", name: "Borderlands", desc: "Northern lights, comic ink, loot yellow", tone: "dark", accent: "#ffc21f", background: "image", glass: true, liquidGlass: false, preview: ["#0a1638 url(../backgrounds/borderlands.webp) 10% 75% / 170%", "#0a1638", "#ffc21f", "#ffffff"], extra: { bgImage: "builtin:borderlands" } },
	{ id: "boneworks", name: "Boneworks", desc: "Null bodies on patrol, torn hazard stripes", tone: "dark", accent: "#f6b91c", background: "image", glass: true, liquidGlass: false, preview: ["#0b0e0b url(../backgrounds/boneworks.webp) 34% 60% / 190%", "#0b0e0b", "#f6b91c", "#8fd08a"], extra: { bgImage: "builtin:boneworks" } },
	{ id: "sakura", name: "Sakura", desc: "Pink petals at dusk", tone: "dark", accent: "#ffb7d5", background: "snow", bgColor1: "#4a1d3f", bgColor2: "#1a0a1a", glass: true, liquidGlass: false, preview: ["#4a1d3f", "#2a1027", "#ffb7d5", "#fff0f6"], extra: { snowBackdrop: "color", snowColor: "#ffc4dd", snowAmount: 35, snowSpeed: 25, snowSize: 30, snowWind: true, snowRotation: true } },
	{ id: "abyss", name: "Abyss", desc: "Glowing lights in the deep sea", tone: "dark", accent: "#2de2e6", background: "fireflies", glass: true, liquidGlass: false, preview: ["#031322", "#06203a", "#2de2e6", "#dffcff"], extra: { fxUseAccent: true, fxSpeed: 35, fxAmount: 60 } },
	{ id: "lava", name: "Lava", desc: "Molten blobs and warm glass", tone: "dark", accent: "#ff7a18", background: "blobs", glass: true, liquidGlass: false, preview: ["#2a0a02", "#3d1206", "#ff7a18", "#fff1e6"], extra: { fxUseAccent: true, fxSpeed: 40, fxAmount: 55 } },
	{ id: "galaxy", name: "Galaxy", desc: "Planets that move with you", tone: "dark", accent: "#a78bfa", background: "parallax", glass: true, liquidGlass: false, preview: ["#0b0820", "#161033", "#a78bfa", "#efeaff"], extra: { parallaxScene: "space", fxUseAccent: true, parallaxAmount: 55 } },
	{ id: "blueprint", name: "Blueprint", desc: "White lines on drafting blue", tone: "dark", accent: "#ffffff", background: "color", bgColor1: "#1d4e89", bgColor2: "#163d6d", glass: false, liquidGlass: false, preview: ["#1d4e89", "#173f70", "#ffffff", "#e8f1ff"] },
	{ id: "prism", name: "Prism", desc: "Swirling fluid colours", tone: "dark", accent: "#f472b6", background: "fluid", glass: true, liquidGlass: false, preview: ["#000000", "#111018", "#f472b6", "#f5f5ff"], extra: { fluidAuto: 60, fluidBloom: true } },
	{ id: "arcade", name: "Arcade", desc: "Neon cabinet, chunky type", tone: "dark", accent: "#ff2bd6", background: "stars", glass: true, liquidGlass: false, preview: ["#0a0018", "#1b0636", "#ff2bd6", "#2bfff1"], extra: { fxUseAccent: false, fxColor: "#2bfff1", fxSpeed: 60, fxAmount: 60 } },
	{ id: "amber", name: "Amber CRT", desc: "Glowing amber monitor, scanlines", tone: "dark", accent: "#ffb000", background: "matrix", glass: false, liquidGlass: false, preview: ["#120a00", "#1c1100", "#ffb000", "#ffcc66"], extra: { matrixColor: "#ffb000", matrixChars: "binary", matrixRainbow: false, matrixGlow: true, matrixDensity: 35, matrixSpeed: 30 } },
	{ id: "aurora", name: "Northern Lights", desc: "Aurora over a frozen night", tone: "dark", accent: "#5eead4", background: "aurora", glass: true, liquidGlass: false, preview: ["#03121a", "#082430", "#5eead4", "#e6fffa"], extra: { fxUseAccent: true, fxSpeed: 40, fxAmount: 60 } },
	{ id: "noir", name: "Noir", desc: "Black and white, rain on glass", tone: "dark", accent: "#e5e5e5", background: "rain", glass: true, liquidGlass: false, preview: ["#0a0a0a", "#1a1a1a", "#e5e5e5", "#ffffff"] },
	{ id: "neotokyo", name: "Neo Tokyo", desc: "Night city purples and code", tone: "dark", accent: "#bb9af7", background: "waves", glass: true, liquidGlass: false, preview: ["#1a1b26", "#24283b", "#bb9af7", "#7dcfff"], extra: { fxUseAccent: false, fxColor: "#7aa2f7", fxSpeed: 40, fxAmount: 50 } },
	{ id: "dune", name: "Dune", desc: "Warm sand and serif type", tone: "light", accent: "#b45309", background: "color", bgColor1: "#f2d8a7", bgColor2: "#e0a96d", glass: true, liquidGlass: false, preview: ["#f2d8a7", "#fbeed4", "#b45309", "#3b2410"], extra: { bgGradient: true } },
	{ id: "starchart", name: "Starchart", desc: "Linked stars on deep navy", tone: "dark", accent: "#fbbf24", background: "constellation", glass: true, liquidGlass: false, preview: ["#050a1f", "#0c1433", "#fbbf24", "#e8eeff"], extra: { fxUseAccent: false, fxColor: "#cbd5ff", fxSpeed: 35, fxAmount: 55 } },
	{ id: "candy", name: "Candy Pop", desc: "Bright, bouncy and round", tone: "light", accent: "#7c3aed", background: "color", bgColor1: "#a5f3fc", bgColor2: "#fbcfe8", glass: true, liquidGlass: false, preview: ["#c7f9ff", "#ffffff", "#7c3aed", "#2e1065"], extra: { bgGradient: true } },
	{ id: "glitch", name: "Glitch", desc: "RGB split and broken signal", tone: "dark", accent: "#00ff9c", background: "fireworks", glass: false, liquidGlass: false, preview: ["#050505", "#0f0f0f", "#00ff9c", "#ff0055"], extra: { fxUseAccent: false, fxColor: "#00ff9c", fxSpeed: 55, fxAmount: 35 } },
	{ id: "mono", name: "Mono", desc: "Pure black and white, nothing else", tone: "dark", accent: "#ffffff", background: "color", bgColor1: "#000000", bgColor2: "#000000", glass: false, liquidGlass: false, preview: ["#000000", "#0d0d0d", "#ffffff", "#ffffff"], extra: { bgGradient: false } },
	{ id: "steampunk", name: "Steampunk", desc: "Brass, leather and lamplight", tone: "dark", accent: "#d4a24c", background: "fireflies", glass: true, liquidGlass: false, preview: ["#1c120a", "#2b1d10", "#d4a24c", "#f3e3c3"], extra: { fxUseAccent: true, fxSpeed: 30, fxAmount: 45 } },
	{ id: "bubblegum", name: "Bubblegum", desc: "Soft pink, round everything", tone: "light", accent: "#e83e8c", background: "color", bgColor1: "#ffd1e6", bgColor2: "#fff0f7", glass: true, liquidGlass: false, preview: ["#ffd9ea", "#ffffff", "#e83e8c", "#4a1030"] },
];
const LAYOUTS = ["floating", "classic", "compact", "bottom", "sidebar"];

// ---------- Your own themes ----------
// Made in the playground on the Themes page: parts of different themes put together. Saved as
// { id, name, parts: { part: theme id }, colors: { accent, panel, text }, bg }, where bg holds the
// background settings when the background is your own one (parts.background is "own").
// lib/theme-mix.js turns them into styles.
const BG_KEYS = Object.keys(DEFAULTS).filter((k) => /^(background|bg(?!ImageOwn)|rain|lightning|matrix|snow|fx|parallax|fluid|sw|lv|cloud|fog|tunnel|jelly)/.test(k));
const currentBackground = () => Object.fromEntries(BG_KEYS.map((k) => [k, settings[k]]));
function cleanTheme(d) {
	if (!d || typeof d !== "object") return null;
	const known = (id) => THEMES.some((t) => t.id === id);
	const bg = {};
	for (const k of BG_KEYS) if (typeof d.bg?.[k] === typeof DEFAULTS[k]) bg[k] = d.bg[k];
	const parts = {};
	for (const { id } of JetMix.PARTS) {
		const v = d.parts?.[id];
		parts[id] = known(v) || (id === "greeting" && v === "none") || (id === "background" && v === "own" && bg.background) ? v : "jetstream";
	}
	const colors = {};
	for (const k of ["accent", "panel", "text"]) if (JetMix.isHex(d.colors?.[k])) colors[k] = d.colors[k];
	const out = { id: /^my-[a-z0-9]{1,20}$/.test(d.id) ? d.id : "", name: String(d.name || "").trim().slice(0, 30) || "My theme", parts, colors };
	if (parts.background === "own") out.bg = bg;
	return out;
}
// The same shape as an entry in THEMES, so the rest of the app needn't know the difference.
function mixedTheme(d) {
	const from = (part) => THEMES.find((t) => t.id === d.parts[part]) || THEMES[0];
	const b = from("background"), c = from("colors"), own = d.parts.background === "own" ? d.bg : null;
	const accent = d.colors.accent || from("accent").accent;
	const light = d.colors.panel ? JetMix.light(d.colors.panel) : c.tone === "light";
	let shown = b.preview[0];
	if (own) {
		shown = own.background === "color" ? (own.bgGradient === false ? own.bgColor1 : `linear-gradient(160deg, ${own.bgColor1}, ${own.bgColor2})`)
			: own.background === "image" && own.bgImage.startsWith("builtin:") ? `url(${builtinBgUrl(own.bgImage)}) center / cover` : "#16202e";
	}
	// An effect drawn in the accent colour keeps the colour it has in its own theme.
	const extra = own || { ...b.extra, ...(b.extra?.fxUseAccent ? { fxUseAccent: false, fxColor: b.accent } : {}) };
	return {
		id: d.id, name: d.name, custom: d, tone: light ? "light" : "dark", accent,
		background: own ? own.background : b.background, bgColor1: own ? "" : b.bgColor1, bgColor2: own ? "" : b.bgColor2,
		glass: from("shape").glass, liquidGlass: from("shape").liquidGlass, greeting: d.parts.greeting,
		preview: [shown, d.colors.panel || c.preview[1], accent, d.colors.text || c.preview[3]], extra,
		mix: { light, darkBg: own ? own.background !== "color" || !JetMix.light(own.bgColor1) : b.tone !== "light", accent },
	};
}
let customThemes = [loadJSON("jetstream:themes", [])].flat().map(cleanTheme).filter((d) => d?.id);
const themeById = (id) => THEMES.find((t) => t.id === id) || customThemes.filter((d) => d.id === id).map(mixedTheme)[0];
// The fonts its clock and text need, under its own name.
function mixFonts(d, id = d.id) {
	const list = JetFonts.THEME_FONTS;
	list[id] = [...new Set([...(list[d.parts.text] || []), ...(list[d.parts.clock] || [])])];
}
customThemes.forEach((d) => mixFonts(d));
function storeThemes() {
	localStorage.setItem("jetstream:themes", JSON.stringify(customThemes));
	customThemes.forEach((d) => mixFonts(d));
}
async function saveTheme(def) {
	const d = cleanTheme(def);
	d.id ||= "my-" + Date.now().toString(36);
	const i = customThemes.findIndex((x) => x.id === d.id);
	if (i < 0) customThemes.push(d);
	else customThemes[i] = d;
	storeThemes();
	return d.id;
}
function deleteTheme(id) {
	customThemes = customThemes.filter((d) => d.id !== id);
	storeThemes();
	if (settings.theme === id) return applyTheme("jetstream");
}

// Both stylesheets, read once; null if they can't be.
let themeSheets = null;
function loadThemeSheets() {
	return (themeSheets ||= Promise.all(["themes.css", "pages/pages.css"].map(async (f) => {
		const r = await fetch(BASE + f);
		if (!r.ok) throw new Error(f + ": " + r.status);
		return r.text();
	})).then(([main, pages]) => ({ main, pages })).catch((e) => {
		themeSheets = null;
		throw e;
	}));
}
const compileTheme = async (t) => JetMix.compile(await loadThemeSheets(), t.custom, t.mix);
// The styles of the theme in use. The last ones are remembered, so they're there from the start;
// they are built again each time in case the themes themselves changed.
let mixCss = { key: "", main: "", pages: "" };
function applyMix(t) {
	let el = $("mix-css");
	if (!t?.custom) return void el?.remove();
	const key = JSON.stringify([t.custom.parts, t.custom.colors, t.mix]);
	if (!el) {
		el = document.createElement("style");
		el.id = "mix-css";
		document.head.appendChild(el);
	}
	if (mixCss.key !== key) {
		const saved = loadJSON("jetstream:mixcss", {});
		if (saved.key === key) mixCss = saved;
	} else if (mixCss.fresh) {
		if (el.textContent !== mixCss.main) el.textContent = mixCss.main;
		return;
	}
	if (mixCss.key === key) el.textContent = mixCss.main;
	compileTheme(t).then((css) => {
		if (settings.theme !== t.id) return;
		mixCss = { key, ...css };
		localStorage.setItem("jetstream:mixcss", JSON.stringify(mixCss));
		mixCss.fresh = true;
		el.textContent = css.main;
		themePages();
	}).catch((e) => console.warn("Couldn't build your theme:", e));
}
// Built-in pages (Settings, Games, AI, History…) follow the theme straight away.
function themePages() {
	for (const t of tabs) {
		if (!t.internal) continue;
		try {
			t.iframe.contentWindow.JetPages?.applyTheme(settings);
		} catch {}
	}
}

function applyTheme(id) {
	const t = themeById(id);
	if (!t) return;
	const patch = { theme: t.id, accent: t.accent, background: t.background, glass: t.glass, liquidGlass: t.liquidGlass, bgGradient: true, font: "theme", clockFont: "theme" };
	if (t.bgColor1) Object.assign(patch, { bgColor1: t.bgColor1, bgColor2: t.bgColor2 });
	// Some themes also set up their background (snow colour, scene, code colour...).
	if (t.extra) Object.assign(patch, t.extra);
	// A theme's own picture doesn't replace yours for good: yours comes back with the next theme.
	const shown = themeById(settings.theme)?.extra?.bgImage;
	const ownShowing = !shown || (settings.bgImage !== shown && !themePictures().some((p) => p.value === settings.bgImage));
	if (patch.bgImage && ownShowing) patch.bgImageOwn = settings.bgImage;
	else if (!patch.bgImage && !ownShowing) patch.bgImage = settings.bgImageOwn;
	return updateSettings(patch);
}

// ---------- Background gallery ----------
// Landscape photos for the Rain and Picture backgrounds, from Unsplash (Unsplash License) served by
// Lorem Picsum at fixed addresses. The picture is saved as its address and loads through the proxy
// like any picture link.
const BG_GALLERY = [
	{ builtin: "firstlight", name: "First Light", cat: "themes" },
	{ builtin: "cyberpunk", name: "Night City", cat: "themes" },
	{ builtin: "hitman", name: "Agent 47", cat: "themes" },
	{ builtin: "gta6", name: "Vice City", cat: "themes" },
	{ builtin: "halflife", name: "The Citadel", cat: "themes" },
	{ builtin: "portal", name: "Aperture Science", cat: "themes" },
	{ builtin: "doom", name: "Hell", cat: "themes" },
	{ builtin: "minecraft", name: "Savanna", cat: "themes" },
	{ builtin: "mw4", name: "MW4: both in turn", cat: "themes" },
	{ builtin: "mw4mask", name: "MW4: the mask", cat: "themes" },
	{ builtin: "mw4squad", name: "MW4: the squad", cat: "themes" },
	{ builtin: "deathstranding", name: "The long walk", cat: "themes" },
	{ builtin: "rdr2", name: "Outlaw sunset", cat: "themes" },
	{ builtin: "borderlands", name: "Pandora", cat: "themes" },
	{ builtin: "boneworks", name: "Null bodies", cat: "themes" },
	{ id: 29, name: "Rocky peaks", author: "Go Wild", cat: "mountains" },
	{ id: 235, name: "Snowy summit", author: "Paul E. Harrer", cat: "mountains" },
	{ id: 256, name: "Alpine snow", author: "Sylwia Bartyzel", cat: "mountains" },
	{ id: 296, name: "Mountain range", author: "Greg Shield", cat: "mountains" },
	{ id: 327, name: "Glacier peaks", author: "Ryan Schroeder", cat: "mountains" },
	{ id: 377, name: "Misty mountains", author: "Martin Staněk", cat: "mountains" },
	{ id: 406, name: "Above the clouds", author: "Roland Batke-Mutschler", cat: "mountains" },
	{ id: 128, name: "Mountain lake", author: "Matteo Minelli", cat: "mountains" },
	{ id: 15, name: "Waterfall", author: "Paul Jarvis", cat: "forests" },
	{ id: 28, name: "Forest stream", author: "Jerry Adney", cat: "forests" },
	{ id: 227, name: "Misty forest path", author: "Andrea Boldizsar", cat: "forests" },
	{ id: 229, name: "Foggy woods", author: "Orlova Maria", cat: "forests" },
	{ id: 353, name: "Cloud forest", author: "Forrest Cavale", cat: "forests" },
	{ id: 287, name: "Green valley", author: "Aleksandra Boguslawska", cat: "forests" },
	{ id: 10, name: "Pine coast", author: "Paul Jarvis", cat: "water" },
	{ id: 162, name: "Coast from above", author: "Dillon McIntosh", cat: "water" },
	{ id: 218, name: "Sea cliffs", author: "Monika Majkowska", cat: "water" },
	{ id: 323, name: "Cliffs and cove", author: "Paweł Wojciechowski", cat: "water" },
	{ id: 374, name: "Bay", author: "Ma. Alejandra", cat: "water" },
	{ id: 381, name: "Fjord", author: "Nick West", cat: "water" },
	{ id: 384, name: "Ocean waves", author: "Griffin Keller", cat: "water" },
	{ id: 46, name: "Desert canyon", author: "Jeffrey Kam", cat: "land" },
	{ id: 184, name: "Dunes at dusk", author: "Tim de Groot", cat: "land" },
	{ id: 110, name: "Savanna sunset", author: "Kenneth Thewissen", cat: "land" },
	{ id: 198, name: "Rolling hills", author: "Sylwia Bartyzel", cat: "land" },
	{ id: 206, name: "Golden meadow", author: "Philipp Reiner", cat: "land" },
	{ id: 54, name: "Clouds", author: "Nicholas Swanson", cat: "land" },
	{ id: 122, name: "City lights", author: "Vadim Sherbakov", cat: "cities" },
	{ id: 249, name: "Skyline at night", author: "Anders Jildén", cat: "cities" },
	{ id: 392, name: "Golden Gate", author: "Chris Brignola", cat: "cities" },
];
// A name here stands for several pictures: each new start page gets the next one.
const PICTURE_SETS = { mw4: ["mw4mask", "mw4squad"] };
let pictureTurn = Math.floor(Math.random() * 2);
let pictureShown = 0;
function builtinName(v) {
	const name = v.slice(8);
	const set = Object.hasOwn(PICTURE_SETS, name) && PICTURE_SETS[name];
	if (!set) return name;
	// Over a website the last one stays, as it only shows around the edges.
	if (activeTab && !activeTab.url) pictureShown = activeTab.pictureTurn ??= pictureTurn++;
	return set[pictureShown % set.length];
}
// The pictures to choose from for a theme that has several: [{ value (for bgImage), name, urls }].
function themePictures(id = settings.theme) {
	const t = themeById(id);
	const own = t?.background === "image" && t.extra?.bgImage?.slice(8);
	if (!own || !Object.hasOwn(PICTURE_SETS, own)) return [];
	return [own, ...PICTURE_SETS[own]].map((name) => ({
		value: "builtin:" + name,
		name: BG_GALLERY.find((p) => p.builtin === name).name.replace(/^.*: (.)/, (_, c) => c.toUpperCase()),
		urls: (name === own ? PICTURE_SETS[own] : [name]).map((n) => BASE + "backgrounds/" + n + ".webp"),
	}));
}
// Buttons for them, shared by Settings and Customize. The "in turn" one shows half of each picture.
const themePictureButtons = (cls) => themePictures().map((p) => `<button type="button" class="${cls}" data-picture="${p.value}" title="${p.name}">` +
	`<i>${p.urls.map((u) => `<i style="background-image:url('${u}')"></i>`).join("")}</i><span>${p.name}</span></button>`).join("");
// Loaded ahead, so the next one appears at once.
const preloaded = {};
function preloadPictures(v) {
	for (const name of PICTURE_SETS[v.slice(8)] || []) preloaded[name] ||= Object.assign(new Image(), { src: BASE + "backgrounds/" + name + ".webp" });
}
const builtinBgUrl = (v) => BASE + "backgrounds/" + builtinName(v) + ".webp";
const galleryUrl = (id, w = 1920, h = 1080) => `https://picsum.photos/id/${id}/${w}/${h}`;

// ---------- Languages ----------
// tag: BCP-47 tag sent to sites. ddg: DuckDuckGo region code (kl), where it isn't "<region>-<lang>".
const LANGUAGES = [
	{ tag: "en-US", name: "English (US)" },
	{ tag: "en-GB", name: "English (UK)" },
	{ tag: "es-ES", name: "Español (España)" },
	{ tag: "es-MX", name: "Español (Latinoamérica)" },
	{ tag: "fr-FR", name: "Français" },
	{ tag: "de-DE", name: "Deutsch" },
	{ tag: "it-IT", name: "Italiano" },
	{ tag: "pt-BR", name: "Português (Brasil)" },
	{ tag: "pt-PT", name: "Português (Portugal)" },
	{ tag: "nl-NL", name: "Nederlands" },
	{ tag: "pl-PL", name: "Polski" },
	{ tag: "sv-SE", name: "Svenska" },
	{ tag: "tr-TR", name: "Türkçe" },
	{ tag: "ru-RU", name: "Русский" },
	{ tag: "uk-UA", name: "Українська" },
	{ tag: "ar-SA", name: "العربية", ddg: "xa-ar" },
	{ tag: "hi-IN", name: "हिन्दी", ddg: "in-en" },
	{ tag: "id-ID", name: "Bahasa Indonesia" },
	{ tag: "vi-VN", name: "Tiếng Việt" },
	{ tag: "th-TH", name: "ไทย" },
	{ tag: "ja-JP", name: "日本語", ddg: "jp-jp" },
	{ tag: "ko-KR", name: "한국어", ddg: "kr-kr" },
	{ tag: "zh-CN", name: "中文 (简体)" },
	{ tag: "zh-TW", name: "中文 (繁體)", ddg: "tw-tzh" },
];

// Resolve the chosen language (or "auto" = this browser's language) to the codes each engine wants.
function currentLanguage() {
	let tag = settings.lang;
	if (!tag || tag === "auto") tag = navigator.language || "en-US";
	const known = LANGUAGES.find((l) => l.tag.toLowerCase() === tag.toLowerCase());
	let [lang, region] = tag.split("-");
	lang = lang.toLowerCase();
	region = (region || (lang === "en" ? "US" : lang)).toUpperCase();
	return {
		tag: `${lang}-${region}`,
		lang,
		region,
		ddg: known?.ddg || `${region.toLowerCase()}-${lang}`,
		acceptLanguage: lang === "en" ? `${lang}-${region},en;q=0.9` : `${lang}-${region},${lang};q=0.9,en;q=0.5`,
	};
}

const SEARCH_ENGINES = {
	duckduckgo: (q, l) => `https://duckduckgo.com/?q=${q}&kl=${l.ddg}&kad=${l.lang}_${l.region}`,
	google: (q, l) => `https://www.google.com/search?q=${q}&hl=${l.lang}&gl=${l.region.toLowerCase()}`,
	bing: (q, l) => `https://www.bing.com/search?q=${q}&setlang=${l.lang}&cc=${l.region}&mkt=${l.lang}-${l.region}`,
	brave: (q, l) => `https://search.brave.com/search?q=${q}&country=${l.region.toLowerCase()}&lang=${l.lang}`,
	custom: (q) => (settings.customSearch.includes("%s") ? settings.customSearch.replace("%s", q) : SEARCH_ENGINES.duckduckgo(q, currentLanguage())),
};

const CONNECTION_LIMITS = {
	normal: [50, 40, 6], // libcurl.js defaults: total, kept alive, per host
	high: [120, 100, 14], // more parallel downloads for image-heavy pages
};

const TRANSPORTS = {
	libcurl: {
		src: "vendor/libcurl/index.js",
		make: (wisp) => {
			const T = self.LibcurlTransport;
			const Client = T.LibcurlClient || T.default;
			return new Client({ wisp, websocket: wisp, connections: CONNECTION_LIMITS[settings.connections] || CONNECTION_LIMITS.normal });
		},
	},
	epoxy: {
		src: "vendor/epoxy/index.js",
		make: (wisp) => {
			const T = self.EpoxyTransport;
			const Client = T.EpoxyClient || T.default;
			return new Client({ wisp });
		},
	},
};

const $ = (id) => document.getElementById(id);
const els = {
	progress: $("progress"), home: $("home"), viewport: $("viewport"), loader: $("loader"), loaderText: $("loader-text"), status: $("status"),
	rain: $("rain"), fx: $("fx"), snow: $("snow"), parallax: $("parallax"), fluid: $("fluid"), snowglass: $("snowglass"), lively: $("lively"), jellyfish: $("jellyfish"), bg: $("bg"), bgDim: $("bg-dim"), tabs: $("tabs"), star: $("btn-star"),
	homeForm: $("home-form"), homeInput: $("home-input"),
	barForm: $("bar-form"), barInput: $("bar-input"),
	scGrid: $("sc-grid"), scSection: document.querySelector(".shortcuts"),
};

const ICONS = {
	sound: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /></svg>',
	muted: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" /></svg>',
	close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg>',
	globe: '<svg class="fav fav-fallback" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></svg>',
	gear: '<svg class="fav fav-fallback" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></svg>',
	clock: '<svg class="fav fav-fallback" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>',
	plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>',
	code: '<svg class="fav fav-fallback" viewBox="0 0 24 24"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5" /></svg>',
	sparkle: '<svg class="fav fav-fallback" viewBox="0 0 24 24"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" /></svg>',
	chat: '<svg class="fav fav-fallback" viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" /><path d="M8.5 11h.01M12 11h.01M15.5 11h.01" /></svg>',
	palette: '<svg class="fav fav-fallback" viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 0 18c1.6 0 2-1 1.6-2.1-.5-1.3.2-2.4 1.6-2.4H17a4 4 0 0 0 4-4c0-5.2-4-9.5-9-9.5z" /><path d="M7.5 12h.01M9.5 7.8h.01M14.5 7.8h.01" /></svg>',
	joystick: '<svg class="fav fav-fallback" viewBox="0 0 24 24"><path d="M12 4a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM12 9v6" /><rect x="4" y="15" width="16" height="5" rx="2" /><path d="M7.5 17.5h.01" /></svg>',
	gamepad: '<svg class="fav fav-fallback" viewBox="0 0 24 24"><path d="M6 8h12a4 4 0 0 1 4 4v1a4 4 0 0 1-7 2.6L14 14h-4l-1 1.6A4 4 0 0 1 2 13v-1a4 4 0 0 1 4-4z" /><path d="M7 10.5v3M5.5 12h3" /><circle cx="16" cy="11" r=".6" /><circle cx="18" cy="13" r=".6" /></svg>',
};

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// ---------- Storage ----------

function loadJSON(key, fallback) {
	try {
		const v = JSON.parse(localStorage.getItem(key));
		return v ?? fallback;
	} catch {
		return fallback;
	}
}
// Cloaking is always on: Jetstream moves itself into an about:blank tab (hiding the original tab
// from history) and the tab always wears a disguise. Only which disguise is used can be changed.
const DEFAULT_DISGUISE = { cloakTitle: "Home", cloakIcon: "https://ssl.gstatic.com/classroom/favicon.png" }; // Google Classroom
function enforceCloak(s) {
	s.autoBlank = true;
	s.blankLeave = true;
	delete s.cloakWhenAway; // older option to disguise only in the background
	if (!s.cloakTitle && !s.cloakIcon) Object.assign(s, DEFAULT_DISGUISE);
	s.cloakTitle ||= DEFAULT_DISGUISE.cloakTitle;
	s.cloakIcon ||= DEFAULT_DISGUISE.cloakIcon;
	return s;
}

function loadSettings() {
	const saved = loadJSON("jetstream:settings", {});
	const s = { ...DEFAULTS, ...saved };
	// Older versions stored a search URL template instead of an engine name.
	if (!SEARCH_ENGINES[s.search]) {
		s.search = Object.keys(SEARCH_ENGINES).find((k) => String(s.search).includes(k)) || DEFAULTS.search;
	}
	// Older versions saved the old default server; switch those users to automatic selection.
	// (wispPicked marks a server chosen on purpose in the VPN panel.)
	if (s.wisp === "wss://wisp.mercurywork.shop/" && !s.wispPicked) s.wisp = "";
	// poketube.fun was the YouTube front-end default for a day; it doesn't play through the relays.
	if (s.ytFrontend === "https://poketube.fun") s.ytFrontend = DEFAULTS.ytFrontend;
	// Older versions had a single "rain" on/off switch.
	if (saved.rain === false && !saved.background) s.background = "image";
	// Version 1.4 had a three-way "glass style" setting.
	if (saved.glassStyle) {
		s.liquidGlass = saved.glassStyle === "liquid";
		s.glass = saved.glassStyle !== "off";
		delete s.glassStyle;
	}
	delete s.rain;
	return enforceCloak(s);
}
let settings = loadSettings();
let shortcuts = loadJSON("jetstream:shortcuts", DEFAULT_SHORTCUTS);
// Shortcuts added to the defaults later are added once to saved lists too (removing one keeps it removed).
for (const [flag, sc] of [["jetstream:added:duckai", { name: "Duck.ai", url: "https://duck.ai" }]]) {
	if (localStorage.getItem(flag)) continue;
	localStorage.setItem(flag, "1");
	if (!shortcuts.some((s) => String(s.url).includes("duck.ai"))) {
		shortcuts.push(sc);
		localStorage.setItem("jetstream:shortcuts", JSON.stringify(shortcuts));
	}
}
let visits = loadJSON("jetstream:history", []);
const saveSettings = () => localStorage.setItem("jetstream:settings", JSON.stringify(settings));
const saveShortcuts = () => localStorage.setItem("jetstream:shortcuts", JSON.stringify(shortcuts));
const saveHistory = () => localStorage.setItem("jetstream:history", JSON.stringify(visits));

// A short message at the bottom of the window that fades after a few seconds.
let tipTimer = 0;
function flashTip(msg) {
	let el = $("tip");
	if (!el) {
		el = document.createElement("div");
		el.id = "tip";
		el.setAttribute("role", "status");
		document.body.appendChild(el);
	}
	el.textContent = msg;
	el.classList.add("on");
	clearTimeout(tipTimer);
	tipTimer = setTimeout(() => el.classList.remove("on"), 3000);
}

function setStatus(msg, isErr = false) {
	els.status.textContent = msg;
	els.status.classList.toggle("err", isErr);
}

function loadScript(src) {
	return new Promise((resolve, reject) => {
		const s = document.createElement("script");
		s.src = src;
		s.onload = resolve;
		s.onerror = () => reject(new Error("Failed to load " + src));
		document.head.appendChild(s);
	});
}

// ---------- Liquid glass: two styles ----------
// "svg" is Jetstream's own lib/liquid-glass.js (an SVG filter, Chromium only). "webgl" is Liquid
// Glass UI (lib/liquid-glass-gl.js, WebGL2, any current browser), loaded the first time it's
// picked. Every LiquidGlass.attach() is remembered, so switching moves the glass across.
const GL_SUPPORTED = (() => {
	try {
		return !!document.createElement("canvas").getContext("webgl2");
	} catch {
		return false;
	}
})();
const glassHosts = new Map(); // element -> the options given to LiquidGlass.attach
const svgGlass = { attach: LiquidGlass.attach, detach: LiquidGlass.detach };
let glLoad = null;
let glOn = false;
// Buttons swell under the pointer; panels stay still. The toolbar is darker so its text reads.
const glOptions = (el) =>
	el.matches(".sc, .tab, #bar-form, #cloak-note") ? { kind: "button", tint: el.id === "bar-form" ? 0.5 : 0.3 }
	: el.id === "chrome" ? { kind: "panel", tint: 0.7, blur: 6 }
	: { kind: "panel", tint: 0.45 };
LiquidGlass.attach = (el, opts = {}) => {
	if (!el) return;
	glassHosts.set(el, opts);
	if (glOn) window.LiquidGlassGL.attach(el, glOptions(el));
	else svgGlass.attach(el, opts);
};
LiquidGlass.detach = (el) => {
	glassHosts.delete(el);
	svgGlass.detach(el);
	window.LiquidGlassGL?.detach(el);
};

async function applyGlassEngine() {
	const on = settings.liquidGlass && !isLite();
	const wantGL = on && settings.glassEngine === "webgl" && GL_SUPPORTED;
	if (wantGL && !window.LiquidGlassGL) {
		glLoad ||= loadScript(BASE + "lib/liquid-glass-gl.js").catch((e) => {
			glLoad = null;
			throw e;
		});
		try {
			await glLoad;
		} catch {
			return LiquidGlass.setEnabled(on); // couldn't load it: keep the SVG glass
		}
		// It ignores CSS opacity, so the (usually see-through) dimming layer would come out solid black,
		// and it can't read the WebGL rain, so the glass shows the still picture under it.
		window.LiquidGlassGL.except = "#bg-dim, #rain, #fx, #snow, #parallax, #fluid, #snowglass, #lively, #jellyfish";
		if (settings.glassEngine !== "webgl") return; // changed again while loading
	}
	if (wantGL !== glOn) {
		glOn = wantGL;
		for (const [el, opts] of glassHosts) {
			if (glOn) {
				svgGlass.detach(el);
				window.LiquidGlassGL.attach(el, glOptions(el));
			} else {
				window.LiquidGlassGL?.detach(el);
				svgGlass.attach(el, opts);
			}
		}
	}
	LiquidGlass.setEnabled(on && !glOn);
}


// ---------- Proxy boot ----------

let controller = null;
let iconFrame = null; // a frame that is never shown, used to load icons and images through the proxy
let booting = null;
const counters = { blocked: 0, cached: 0 };

// Resolve after the first server that completes a Wisp handshake (it sends a CONTINUE packet).
function probeWisp(url, timeout = 4000) {
	return new Promise((resolve, reject) => {
		const t0 = performance.now();
		let ws;
		const fail = () => {
			clearTimeout(t);
			try { ws.close(); } catch {}
			reject(new Error("unreachable"));
		};
		const t = setTimeout(fail, timeout);
		try {
			ws = new WebSocket(url);
		} catch {
			return fail();
		}
		ws.onmessage = () => {
			clearTimeout(t);
			ws.close();
			resolve({ url, ms: Math.round(performance.now() - t0) });
		};
		ws.onerror = fail;
	});
}

let wispInUse = null;
async function chooseWisp() {
	if (settings.wisp) return settings.wisp;
	// WISP_SERVERS is in order of preference, not just speed: some relays answer the handshake
	// quickest but are blocked or very slow on big sites such as YouTube. Probe them all at once,
	// then take the first one in the list that answered.
	const probes = WISP_SERVERS.map((u) => probeWisp(u).then((r) => r.url, () => null));
	for (const p of probes) {
		const url = await p;
		if (url) return url;
	}
	throw new Error("None of the public Wisp servers answered. Check your connection, or set your own server in Settings.");
}

const transportScripts = {};
async function makeTransport() {
	const t = TRANSPORTS[settings.transport] || TRANSPORTS.libcurl;
	transportScripts[t.src] ||= loadScript(BASE + t.src).catch((e) => {
		delete transportScripts[t.src]; // allow a retry
		throw e;
	});
	const [wisp] = await Promise.all([chooseWisp(), transportScripts[t.src]]);
	wispInUse = wisp;
	updateVpnButton();
	const transport = t.make(wisp);
	if (typeof transport.init === "function" && !transport.ready) await transport.init();
	return transport;
}

// Open connections to the search engine's servers before they're needed.
let lastWarm = 0;
function preconnect(force = false) {
	if (!controller || !settings.preconnect || (!force && Date.now() - lastWarm < 45000)) return;
	lastWarm = Date.now();
	for (const host of ENGINE_HOSTS[settings.search] || []) {
		controller.transport
			// A small GET (HEAD makes libcurl report "partial file" errors); the body is thrown away.
			.request(new URL(`https://${host}/favicon.ico`), "GET", null, [["User-Agent", navigator.userAgent]], undefined)
			.then((r) => r.body?.cancel?.())
			.catch(() => {});
	}
}

// A readable page instead of "Internal Service Worker Error" when a site can't be reached.
function errorPage(error) {
	const msg = escapeHtml(error?.message || error);
	return `<!DOCTYPE html><meta charset="utf-8"><title>Couldn't load page</title>
<style>body{font:15px/1.5 ${getComputedStyle(document.body).fontFamily.replace(/[<>{};]/g, "")};background:#0f1218;color:#e8edf4;display:grid;place-items:center;min-height:90vh;margin:0}
main{max-width:520px;padding:24px}h1{font-size:22px;margin:0 0 8px}p{color:#9aa5b4}
button{font:inherit;background:#8cc4ff;color:#0d1117;border:0;border-radius:8px;padding:8px 16px;font-weight:600;cursor:pointer}
details{margin-top:18px;color:#9aa5b4;font-size:12px}code{word-break:break-all}</style>
<main><h1>This page didn't load</h1>
<p>The site or the proxy server didn't answer in time. This is usually temporary.</p>
<button onclick="location.reload()">Try again</button>
<details><summary>Details</summary><code>${msg}</code></details></main>`;
}

// Hooks every proxied frame gets: language, ad blocking, resource cache, error page.
function installPlugins(f) {
	const plugin = new $scramjet.Plugin("jetstream");

	// Send the chosen language to every site, so results don't follow the Wisp server's location.
	plugin.tap(f.hooks.fetch.request, async (context, props) => {
		const headers = (props.init.headers || []).filter(([k]) => k.toLowerCase() !== "accept-language");
		headers.push(["Accept-Language", currentLanguage().acceptLanguage]);
		props.init.headers = headers;

		// Serve images, fonts and long-lived scripts/styles from the local cache when we have them.
		const dest = context.parsed.destination;
		if (settings.cacheResources && context.request.method === "GET" && JetCache.cacheable(dest)) {
			const hit = await JetCache.get(context.parsed.url.href, dest);
			if (hit) {
				props.earlyResponse = hit;
				counters.cached++;
			}
		}
	});

	// Store fresh network responses for next time (before Scramjet rewrites them).
	plugin.tap(f.hooks.fetch.preresponse, (context, props) => {
		const res = props.response;
		if (!settings.cacheResources || res.headers.has("x-jet-expires")) return;
		if (res.redirected || (res.url && res.url !== context.parsed.url.href)) return;
		JetCache.put(context.parsed.url.href, context.parsed.destination, context.request.method, res);
	});

	// Ad and tracker blocking: answer locally, never touch the network.
	plugin.tap(f.hooks.fetch.intercept, (context, props) => {
		const dest = context.parsed.destination;
		// A YouTube link or embed inside a page: go to the YouTube front-end instead (see youtubeAlt).
		if (dest === "document" || dest === "iframe") {
			const alt = youtubeAlt(context.parsed.url.href);
			if (alt) {
				// This answer is sent as-is (Scramjet doesn't rewrite it), so it has to point at the
				// proxied address itself; a plain redirect would leave the proxy.
				const to = new URL(f.prefix, location.href).href + controller.config.codec.encode(alt);
				const headers = new $scramjet.ScramjetHeaders();
				headers.set("Content-Type", "text/html; charset=utf-8");
				props.response = {
					body: `<!DOCTYPE html><script>location.replace(${JSON.stringify(to)})</script>`,
					headers,
					status: 200,
					statusText: "OK",
				};
				return;
			}
		}
		if (!settings.adblock) return;
		if (dest === "document") return; // never block a page you navigate to
		if (!JetBlocklist.isBlocked(context.parsed.url)) return;
		counters.blocked++;
		props.response = {
			body: dest === "iframe" ? "<!DOCTYPE html>" : null, // a 204 may not have a body, not even ""
			headers: new $scramjet.ScramjetHeaders(),
			status: dest === "iframe" ? 200 : 204,
			statusText: dest === "iframe" ? "OK" : "No Content",
		};
	});

	// Keep <!DOCTYPE html> the very first thing in the page. For some pages (DuckDuckGo, among
	// others) Scramjet puts its scripts in front of it, which makes the browser fall back to old
	// "quirks mode" layout: DuckDuckGo's image results end up hidden behind a full-screen bar.
	const htmlHooks = f.fetchHandler?.hooks?.rewriter?.html;
	if (htmlHooks) {
		plugin.tap(htmlHooks.post, (context) => {
			const kids = context.handler?.root?.children;
			if (!kids) return;
			const i = kids.findIndex((n) => n.type === "directive" && /^!doctype$/i.test(n.name));
			if (i > 0) kids.unshift(...kids.splice(i, 1));
		});
	}

	plugin.tap(f.hooks.error.request, (context, props) => {
		const dest = context.rawrequest.destination;
		if (dest !== "document" && dest !== "iframe") return;
		props.suppressError = true;
		// A link from a proxied page to Jetstream's own site: open it directly instead.
		const raw = context.rawrequest;
		const target = unproxy(String(raw.rawUrl?.href || raw.rawUrl || raw.url || ""));
		if (ownSitePage(target)) {
			props.setResponse = {
				body: `<!DOCTYPE html><script>location.replace(${JSON.stringify(ownSitePage(target) === "other" ? target : "about:blank")})</script>`,
				status: 200,
				statusText: "OK",
				headers: [["Content-Type", "text/html; charset=utf-8"]],
			};
			return;
		}
		props.setResponse = {
			body: errorPage(context.error),
			status: 502,
			statusText: "Bad Gateway",
			headers: [["Content-Type", "text/html; charset=utf-8"]],
		};
	});
}

function createFrame(iframe) {
	const f = controller.createFrame(iframe);
	installPlugins(f);
	// Add lib/shims.js and lib/sound.js (and lib/adhide.js when ads are blocked) to the scripts Scramjet puts at
	// the top of every proxied page.
	const iface = f.fetchHandler?.context?.interface;
	if (iface && !iface.__jetShims) {
		const original = iface.getInjectScripts;
		const shims = new URL(BASE + "lib/shims.js", location.href).href;
		const sound = new URL(BASE + "lib/sound.js", location.href).href;
		const adhide = new URL(BASE + "lib/adhide.js", location.href).href;
		const invidious = new URL(BASE + "lib/invidious.js", location.href).href;
		const glass = new URL(BASE + "lib/liquid-glass.js", location.href).href;
		iface.getInjectScripts = (...args) => {
			const list = [...original(...args), args[3](shims), args[3](sound + (iframe.dataset.jetMuted ? "?muted" : ""))];
			if (settings.adblock) list.push(args[3](adhide));
			// Invidious: Jetstream's look (with liquid glass) and Shorts support.
			if (settings.ytFrontend && !/smarttube/i.test(settings.ytFrontend)) list.push(args[3](glass), args[3](invidious));
			return list;
		};
		iface.__jetShims = true;
	}
	return f;
}

async function boot() {
	if (!("serviceWorker" in navigator)) {
		throw new Error("Service workers are unavailable. Use HTTPS (GitHub Pages is) and a non-private window.");
	}
	// Register the service worker and connect to the Wisp server at the same time.
	setStatus("Connecting…");
	const [reg, transport] = await Promise.all([
		navigator.serviceWorker.register(BASE + "sw.js", { scope: BASE }).then(() => navigator.serviceWorker.ready),
		makeTransport(),
	]);

	const { Controller } = $scramjetController;
	controller = new Controller({
		serviceworker: reg.active,
		transport,
		config: {
			prefix: BASE + "~/sj/",
			scramjetPath: BASE + "vendor/scramjet/scramjet.js",
			injectPath: BASE + "vendor/controller/controller.inject.js",
			wasmPath: BASE + "vendor/scramjet/scramjet.wasm",
		},
		// Scramjet normally attaches a "source map" to every script it rewrites, so sites can read
		// their own code back. Hardly any site needs that, and it makes every script bigger and
		// slower to start. "Faster scripts" in Settings turns it off.
		scramjetConfig: { flags: { sourcemaps: !settings.fastScripts } },
	});
	await controller.wait();
	keepWorkerConnected();
	iconFrame = createFrame();
	setStatus("");
	preconnect(true);
	renderTabs();
	if (settings.bgImage && settings.bgImage !== "upload") applyBackground();
	// Shortcut icons are nice-to-have: load them once the browser is idle so they don't
	// compete with a search the user may already be typing.
	(window.requestIdleCallback || ((cb) => setTimeout(cb, 1500)))(renderShortcuts, { timeout: 3000 });
}

// The controller talks to the service worker it was started with. When a new version of sw.js
// takes over (after every update of the site), that worker is gone, and every page opened after
// that failed with "couldn't be loaded" until a reload. Reconnect to the worker in charge whenever
// it changes, or asks (sw.js asks when a proxied request arrives and nobody is connected).
function keepWorkerConnected() {
	let busy = false;
	const reconnect = async () => {
		if (busy) return;
		busy = true;
		try {
			const sw = navigator.serviceWorker.controller || (await navigator.serviceWorker.ready).active;
			if (!sw) return;
			if (sw !== controller.serviceWorkerController) controller.serviceWorkerController = sw;
			controller.setupMessagePort();
		} catch (e) {
			console.error("Reconnecting to the service worker failed:", e);
		} finally {
			busy = false;
		}
	};
	navigator.serviceWorker.addEventListener("controllerchange", reconnect);
	navigator.serviceWorker.addEventListener("message", (e) => {
		if (e.data?.$controller$swrevive && controller.serviceWorkerController?.state !== "activated") reconnect();
	});
}

function ensureBooted() {
	if (!booting) {
		booting = boot().catch((e) => {
			booting = null;
			console.error(e);
			setStatus("Error: " + e.message, true);
			throw e;
		});
	}
	return booting;
}

// A URL loaded through the proxy (same origin, so it isn't blocked and works in WebGL).
function proxiedUrl(url) {
	if (!iconFrame) return null;
	return new URL(iconFrame.prefix + controller.config.codec.encode(url), location.href).href;
}
// Places to get a site's icon from, best first. Many sites (Discord, for one) have no
// /favicon.ico, so fall back to Google's and DuckDuckGo's icon services.
function iconSources(url) {
	try {
		const { origin, hostname } = new URL(url);
		if (!iconFrame) return [];
		return [
			origin + "/favicon.ico",
			`https://www.google.com/s2/favicons?domain=${hostname}&sz=64`,
			`https://icons.duckduckgo.com/ip3/${hostname}.ico`,
		].map(proxiedUrl);
	} catch {
		return [];
	}
}

// Remember which icon worked (or didn't) for each site, so the next visit skips failed ones.
// Stored without the proxy prefix, which changes every session.
const iconMemory = loadJSON("jetstream:icons", {});
const iconKey = (src) => src.replace(/^.*?\/~\/sj\/[^/]+\/[^/]+\//, "");
let iconSaveTimer = 0;
function rememberIcon(url, src, ok) {
	let host;
	try {
		host = new URL(url).hostname;
	} catch {
		return;
	}
	const m = (iconMemory[host] ||= { bad: [] });
	const key = iconKey(src);
	if (ok) m.good = key;
	else if (!m.bad.includes(key)) m.bad.push(key);
	clearTimeout(iconSaveTimer);
	iconSaveTimer = setTimeout(() => localStorage.setItem("jetstream:icons", JSON.stringify(iconMemory)), 2000);
}
// The icon to try next for a site, skipping any that already failed. `extra` are icons the page declares.
function nextIcon(url, extra = [], tried = new Set()) {
	let m = null;
	try {
		m = iconMemory[new URL(url).hostname];
	} catch {}
	const list = [...extra, ...iconSources(url)];
	const good = m?.good && list.find((src) => iconKey(src) === m.good);
	if (good && !tried.has(good)) return good;
	return list.find((src) => !tried.has(src) && !m?.bad.includes(iconKey(src))) || null;
}
const proxiedIcon = (url) => nextIcon(url);

// Load a site's icon into an <img>, moving on to the next source whenever one fails.
function loadIcon(img, url, onLoad) {
	const tried = new Set();
	const attempt = () => {
		const src = nextIcon(url, [], tried);
		if (!src) return;
		tried.add(src);
		img.onload = () => {
			rememberIcon(url, src, true);
			onLoad?.();
		};
		img.onerror = () => {
			rememberIcon(url, src, false);
			attempt();
		};
		img.src = src;
	};
	attempt();
}

// ---------- URL helpers ----------

function toUrl(input) {
	input = input.trim();
	if (!input) return null;
	if (/^jetstream:\/\//i.test(input)) return input.toLowerCase();
	if (/^[a-z][a-z0-9+.-]*:\/\//i.test(input)) return input;
	// "example.com", "example.com/path", "localhost:8080"
	if (!/\s/.test(input) && /^[^\s]+\.[a-z]{2,}(?::\d+)?(\/.*)?$/i.test(input)) return "https://" + input;
	const engine = SEARCH_ENGINES[settings.search] || SEARCH_ENGINES.duckduckgo;
	return engine(encodeURIComponent(input), currentLanguage());
}

// YouTube asks visitors coming from the shared relay servers to "confirm you're not a bot" and
// won't send them the video, so YouTube addresses open on a front-end instead (settings.ytFrontend,
// any Invidious or Piped site): it fetches the video on its own server. "local=true" makes Invidious
// stream the video through itself too; other front-ends ignore it. Returns the front-end address
// for a YouTube URL, or null if the URL isn't YouTube or the setting is off.
// SmartTube Web is a one-page app whose screens live after "#": #/watch?v=, #/search?q=,
// #/playlist/ID, #/channel/UC…, #/shorts, #/browse/trending. It plays videos in YouTube's own
// embedded player, so YouTube players inside other pages stay as they are (redirecting them would
// also catch SmartTube's own player).
const SMARTTUBE_URL = "https://chimithechango.github.io/SmartTubeWeb/";
const isSmartTube = (fe) => /smarttube/i.test(fe.hostname + fe.pathname);
function smartTubeAlt(u, host, root, time) {
	const q = u.searchParams;
	const app = root + "/";
	const at = (hash, params = {}) => {
		const p = new URLSearchParams();
		for (const [k, v] of Object.entries(params)) if (v) p.set(k, v);
		const qs = p.toString();
		return app + "#" + hash + (qs ? "?" + qs : "");
	};
	// SmartTube wants plain seconds; YouTube also writes times like "1h2m30s".
	let seconds = "";
	if (time) {
		const hms = String(time).match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
		const n = hms ? (+hms[1] || 0) * 3600 + (+hms[2] || 0) * 60 + (+hms[3] || 0) : 0;
		if (n) seconds = String(n);
	}
	if (host === "youtu.be") {
		const id = u.pathname.slice(1).split("/")[0];
		return id ? at("/watch", { v: id, t: seconds }) : at("/");
	}
	if (host !== "youtube.com" && host !== "youtube-nocookie.com") return null;
	const path = u.pathname.replace(/\/+$/, "") || "/";
	let m;
	if (path.startsWith("/embed/")) return null;
	if (path === "/watch") return q.get("v") ? at("/watch", { v: q.get("v"), t: seconds, list: q.get("list") }) : at("/");
	if ((m = path.match(/^\/(?:shorts|live|v)\/([\w-]+)/))) return at("/watch", { v: m[1], t: seconds });
	if (path === "/shorts") return at("/shorts");
	if (path === "/results") return at("/search", { q: q.get("search_query") || q.get("q") });
	if (path === "/playlist") return q.get("list") ? at("/playlist/" + encodeURIComponent(q.get("list"))) : at("/");
	if (path === "/feed/trending") return at("/browse/trending");
	if (path === "/feed/subscriptions") return at("/subscriptions");
	if (path === "/feed/history") return at("/history");
	if ((m = path.match(/^\/channel\/(UC[\w-]+)/))) return at("/channel/" + m[1]);
	// @handles and old channel names have no SmartTube address: search for the channel instead.
	if ((m = path.match(/^\/(@[^/]+|c\/[^/]+|user\/[^/]+)/))) return at("/search", { q: decodeURIComponent(m[1].replace(/^(c|user)\//, "")), type: "channel" });
	if (path === "/") return at("/");
	return null;
}

function youtubeAlt(url) {
	const base = String(settings.ytFrontend || "").trim().replace(/\/+$/, "");
	if (!base) return null;
	let u, fe;
	try {
		u = new URL(url);
		fe = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(base) ? base : "https://" + base);
	} catch {
		return null;
	}
	if (!/^https?:$/.test(u.protocol) || fe.hostname === u.hostname) return null;
	const host = u.hostname.replace(/^(www|m)\./, "");
	const q = u.searchParams;
	const root = fe.origin + fe.pathname.replace(/\/+$/, "");
	const out = (path, params = {}, local = true) => {
		const o = new URL(root + path);
		for (const [k, v] of Object.entries(params)) if (v) o.searchParams.set(k, v);
		if (local) o.searchParams.set("local", "true");
		return o.href;
	};
	const time = q.get("t") || q.get("start");
	if (isSmartTube(fe)) return smartTubeAlt(u, host, root, time);
	if (host === "youtu.be") {
		const id = u.pathname.slice(1).split("/")[0];
		return id ? out("/watch", { v: id, t: time }) : out("/", {}, false);
	}
	if (host !== "youtube.com" && host !== "youtube-nocookie.com") return null;
	const path = u.pathname.replace(/\/+$/, "") || "/";
	let m;
	if (path === "/watch") return out("/watch", { v: q.get("v"), t: time, list: q.get("list") });
	if ((m = path.match(/^\/(?:shorts|live|v)\/([\w-]+)/))) return out("/watch", { v: m[1], t: time });
	// YouTube's endless Shorts feed has no Invidious page; show Shorts from search instead.
	if (path === "/shorts") return out("/search", { q: "#shorts", type: "video", duration: "short" }, false);
	if ((m = path.match(/^\/embed\/([\w-]+)/))) return out("/embed/" + m[1], { t: time, start: q.get("start"), autoplay: q.get("autoplay") });
	if (path === "/results") return out("/results", { search_query: q.get("search_query") || q.get("q") }, false);
	if (path === "/playlist") return out("/playlist", { list: q.get("list") }, false);
	if (path === "/feed/trending") return out("/feed/trending", {}, false);
	// Channels, keeping the tab (videos, shorts, live, playlists, posts) when there is one.
	if ((m = path.match(/^\/(@[^/]+|channel\/[\w-]+|c\/[^/]+|user\/[^/]+)(?:\/(videos|shorts|streams|playlists|community|posts|podcasts|releases))?/))) {
		const tab = { community: "posts" }[m[2]] || m[2];
		return out("/" + m[1] + (tab ? "/" + tab : ""), {}, false);
	}
	if (path === "/") return out("/", {}, false);
	return null; // YouTube Studio, Music, sign-in and the like stay on YouTube
}

// Scramjet tags navigations with internal "$..." params; hide them from the user.
const stripInternal = (s) =>
	s.replace(/([?&])\$[\w-]+=[^&#]*/g, "$1").replace(/\?&+/, "?").replace(/&{2,}/g, "&").replace(/[?&]+(#|$)/, "$1");

// Read the real URL back out of a tab's proxied iframe.
function realUrl(tab) {
	try {
		const href = tab.iframe.contentWindow.location.href;
		const prefix = new URL(tab.frame.prefix, location.href).href;
		if (!href.startsWith(prefix)) return null;
		return stripInternal(controller.config.codec.decode(stripInternal(href.slice(prefix.length))));
	} catch {
		return null;
	}
}

// Turn a proxied address (".../~/sj/<id>/<id>/<encoded url>") back into the real URL.
// Anything that isn't a proxied address is returned unchanged.
function unproxy(href) {
	const m = String(href).match(/\/~\/sj\/[^/]+\/[^/]+\/([^?#]*)(\?[^#]*)?(#.*)?$/);
	if (!m) return href;
	try {
		return stripInternal(decodeURIComponent(m[1]) + stripInternal(m[2] || "") + (m[3] || ""));
	} catch {
		return href;
	}
}

// ---------- History ----------

function recordHistory(url, title) {
	if (!settings.saveHistory || !/^https?:/i.test(url)) return;
	try {
		url = new URL(url).href; // "https://example.com" and "https://example.com/" are one page
	} catch {
		return;
	}
	const top = visits[0];
	if (top && top.url === url) {
		if (title && top.title !== title) {
			top.title = title;
			saveHistory();
		}
		return;
	}
	visits.unshift({ url, title: title || "", time: Date.now() });
	if (visits.length > 1000) visits.length = 1000;
	saveHistory();
}

// ---------- Tabs ----------

let tabs = [];
let activeTab = null;
let nextTabId = 1;

// opener: the tab a link was opened from; the new tab goes next to it, in its island.
// near: goes next to that tab (a duplicate). pinned, island: where a restored tab belongs.
function newTab(input, { background = false, opener = null, near = null, pinned = false, island = null } = {}) {
	const iframe = document.createElement("iframe");
	iframe.hidden = true;
	iframe.setAttribute("allow", "fullscreen; autoplay; clipboard-read; clipboard-write; encrypted-media; picture-in-picture");
	els.viewport.appendChild(iframe);
	const tab = { id: nextTabId++, iframe, frame: null, url: null, internal: null, title: "New Tab", icon: null, iconTried: new Set(), loading: false, pinned, island };
	iframe.addEventListener("load", () => {
		tab.loading = false;
		if (tab.pending) checkLoaded(tab);
		hookFrameKeys(iframe);
		hookFrameLinks(tab);
		hookFrameMenu(tab);
		applyDark(tab);
		applyZoom(tab);
		syncSound(tab);
		syncTab(tab);
		checkPagesCase(tab);
	});
	placeTab(tab, opener, near);
	if (!background || !activeTab) selectTab(tab);
	else renderTabs();
	if (input) navigate(tab, input);
	else if (!background) els.homeInput.focus();
	return tab;
}

function closeTab(tab) {
	const i = tabs.indexOf(tab);
	if (i < 0) return;
	// The tab shown next: the one after it, or the one before when only that is in the same island.
	const after = tabs[i + 1], before = tabs[i - 1];
	const next = tab.island && after?.island !== tab.island && before?.island === tab.island ? before : after || before;
	// Closing either side of a split ends the split; the other tab stays open.
	if (splitPair?.includes(tab)) {
		const other = splitPair.find((t) => t !== tab);
		splitPair = null;
		if (activeTab === tab && tabs.includes(other)) activeTab = other;
	}
	clearInterval(tab.pendingTimer);
	rememberClosed(tab, i);
	tab.iframe.remove();
	tabs.splice(i, 1);
	if (!tabs.length) return newTab();
	if (activeTab === tab) selectTab(next);
	else renderTabs();
	saveOpenTabs();
}

// Closed tabs, newest last, so they can be opened again. Only kept until Jetstream is closed.
const closedTabs = [];
function rememberClosed(tab, index) {
	const url = tab.opening || pageAddress(tab);
	if (!url || tab.internal === "source") return;
	const island = islands.get(tab.island);
	closedTabs.push({ url, index, pinned: tab.pinned, island: island && { ...island } });
	if (closedTabs.length > 25) closedTabs.shift();
}
function reopenClosed() {
	const was = closedTabs.pop();
	if (!was) return flashTip("No closed tabs to reopen.");
	// Closing the last tab leaves an empty one behind; the reopened tab takes its place.
	const blank = tabs.length === 1 && !activeTab.url && !activeTab.opening ? activeTab : null;
	const tab = newTab(was.url, { pinned: was.pinned });
	if (was.island) tab.island = islands.has(was.island.id) ? was.island.id : createIsland(was.island).id;
	tabs.splice(tabs.indexOf(tab), 1);
	tabs.splice(Math.min(was.index, tabs.length), 0, tab);
	if (blank) closeTab(blank);
	tabsChanged();
}
// Back to the tab you were on before this one.
function lastTab() {
	const other = tabs.filter((t) => t !== activeTab && t.lastActive).sort((a, b) => b.lastActive - a.lastActive)[0];
	if (other) selectTab(other);
}

// Closing by keyboard or middle-click skips pinned tabs, which are easy to lose that way.
function closeTabUnlessPinned(tab) {
	if (tab?.pinned) return flashTip("This tab is pinned. Right-click it to unpin or close it.");
	closeTab(tab);
}

function selectTab(tab) {
	activeTab = tab;
	tab.lastActive = Date.now();
	update();
}

async function navigate(tab, input) {
	let url = toUrl(input);
	if (!url) return;
	url = youtubeAlt(url) || url;

	const internal = url.match(/^jetstream:\/\/([a-z]+)/);
	if (internal) {
		const page = INTERNAL_PAGES[internal[1]];
		if (!page) return;
		tab.internal = internal[1];
		tab.url = `jetstream://${internal[1]}`;
		tab.title = page.title;
		tab.icon = null;
		tab.loading = true;
		beginLoading(tab);
		tab.iframe.src = BASE + page.file;
		update();
		return;
	}

	// Pages on Jetstream's own site (e.g. your other GitHub Pages projects) can't go through
	// the proxy: Scramjet refuses to fetch its own origin. They don't need it, so load them directly.
	const own = ownSitePage(url);
	if (own === "jetstream") return goHome(tab);
	if (own) {
		tab.internal = null;
		tab.direct = true;
		tab.url = url;
		tab.title = new URL(url).pathname.split("/").filter(Boolean).pop() || new URL(url).hostname;
		tab.iconTried = new Set();
		tab.icon = new URL("/favicon.ico", url).href;
		tab.loading = true;
		beginLoading(tab);
		tab.iframe.src = url;
		recordHistory(url, "");
		update();
		return;
	}

	tab.opening = url; // still saved with the open tabs if the proxy is slow to start, or can't
	saveOpenTabs();
	try {
		await ensureBooted();
	} catch {
		return;
	}
	tab.opening = null;
	if (!tabs.includes(tab)) return; // closed meanwhile
	if (!tab.frame) tab.frame = createFrame(tab.iframe);
	tab.internal = null;
	tab.direct = false;
	tab.url = url;
	tab.title = new URL(url).hostname.replace(/^www\./, "");
	tab.iconTried = new Set();
	tab.icon = proxiedIcon(url);
	tab.loading = true;
	beginLoading(tab);
	tab.frame.go(url);
	recordHistory(url, "");
	update();
}

// ---------- Loading screen ----------
// While a page is starting to load, a dark loading screen covers its frame, so you don't get a
// white flash or a half-drawn page. The page fades in once its new document is ready (or after
// a few seconds, whichever comes first).

const LOADER_MAX_MS = 8000;
function beginLoading(tab) {
	let oldDoc = null;
	try {
		oldDoc = tab.iframe.contentDocument;
	} catch {}
	tab.pending = { oldDoc, since: Date.now() };
	tab.iframe.classList.add("pending");
	clearInterval(tab.pendingTimer);
	tab.pendingTimer = setInterval(() => checkLoaded(tab), 100);
	updateLoader();
}

function checkLoaded(tab) {
	const p = tab.pending;
	if (!p) return clearInterval(tab.pendingTimer);
	if (Date.now() - p.since > LOADER_MAX_MS) return endLoading(tab);
	try {
		const doc = tab.iframe.contentDocument;
		if (!doc) return endLoading(tab); // not ours to look at: just show it
		// The frame still shows the old page (or the empty one a new frame starts with).
		if (doc === p.oldDoc || tab.iframe.contentWindow.location.href === "about:blank") return;
		if (doc.readyState !== "loading" && doc.body) endLoading(tab);
	} catch {
		endLoading(tab);
	}
}

function endLoading(tab) {
	if (!tab.pending) return;
	tab.pending = null;
	clearInterval(tab.pendingTimer);
	applyZoom(tab); // before it's shown, so it doesn't jump
	tab.iframe.classList.remove("pending");
	updateLoader();
}

function updateLoader() {
	const tab = activeTab;
	const show = !!(tab?.pending && tab.url);
	els.loader.classList.toggle("on", show);
	if (!show) return;
	let label = tab.url;
	try {
		label = tab.internal ? INTERNAL_PAGES[tab.internal].title : new URL(tab.url).hostname.replace(/^www\./, "");
	} catch {}
	els.loaderText.textContent = label;
}

// Is this URL on the same site Jetstream is served from? "jetstream" = Jetstream itself.
function ownSitePage(url) {
	let u;
	try {
		u = new URL(url);
	} catch {
		return null;
	}
	if (u.origin !== location.origin) return null;
	// Games that come with Jetstream (play/) open like any other page.
	if (u.pathname.startsWith(BASE + "play/")) return "other";
	if (u.pathname.startsWith(BASE) || u.pathname + "/" === BASE) return "jetstream";
	return "other";
}

// ---------- GitHub Pages: ignore capitalisation ----------
// GitHub Pages project addresses are case-sensitive (user.github.io/Wasteland-RPG works,
// /wasteland-rpg is "not found"). When a *.github.io page comes back as GitHub's "not found"
// page, look up that account's repositories and retry with the right capitalisation.

const pagesRepoCache = new Map(); // "user" -> Promise<string[]> of repo names with Pages
function pagesRepos(user) {
	if (!pagesRepoCache.has(user)) {
		pagesRepoCache.set(user, (async () => {
			const names = [];
			for (let page = 1; page <= 10; page++) {
				const res = await fetch(`https://api.github.com/users/${encodeURIComponent(user)}/repos?per_page=100&page=${page}`, {
					headers: { Accept: "application/vnd.github+json" },
				});
				if (!res.ok) break;
				const list = await res.json();
				for (const r of list) if (r.has_pages) names.push(r.name);
				if (list.length < 100) break;
			}
			// Folders at the top of the account's own site (user.github.io repository) count too.
			try {
				const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(user)}/${encodeURIComponent(user)}.github.io/contents/`, {
					headers: { Accept: "application/vnd.github+json" },
				});
				if (res.ok) for (const f of await res.json()) if (f.type === "dir" || /\.html?$/i.test(f.name)) names.push(f.name);
			} catch {}
			return names;
		})().catch(() => []));
	}
	return pagesRepoCache.get(user);
}

// The same address with the repository name spelled the way GitHub has it, or null.
async function fixPagesCase(url) {
	let u;
	try {
		u = new URL(url);
	} catch {
		return null;
	}
	const m = u.hostname.toLowerCase().match(/^([a-z0-9-]+)\.github\.io$/);
	if (!m) return null;
	const parts = u.pathname.split("/");
	const first = parts[1];
	if (!first) return null;
	const repos = await pagesRepos(m[1]);
	const want = decodeURIComponent(first).toLowerCase();
	const hit = repos.find((name) => name.toLowerCase() === want);
	if (!hit || hit === decodeURIComponent(first)) return null;
	parts[1] = encodeURIComponent(hit);
	u.pathname = parts.join("/");
	return u.href;
}

const isPagesNotFound = (doc) => /^(Site|Page) not found · GitHub Pages$/.test(doc?.title || "");

// Called when a tab finishes loading.
async function checkPagesCase(tab) {
	let doc;
	try {
		doc = tab.iframe.contentDocument;
	} catch {
		return;
	}
	if (!tab.url || tab.internal || !isPagesNotFound(doc)) return;
	const fixed = await fixPagesCase(tab.url);
	if (!fixed || tab.caseFixed === fixed) return;
	tab.caseFixed = fixed;
	navigate(tab, fixed);
}

// Open a built-in page, reusing its tab if one is already open.
function openInternal(name) {
	const existing = tabs.find((t) => t.internal === name);
	if (existing) return selectTab(existing);
	if (!activeTab.url) navigate(activeTab, `jetstream://${name}`);
	else newTab(`jetstream://${name}`);
}

function goHome(tab) {
	tab.opening = null;
	tab.greeting = null;
	tab.pictureTurn = null;
	tab.url = null;
	tab.internal = null;
	tab.title = "New Tab";
	tab.icon = null;
	tab.loading = false;
	endLoading(tab);
	tab.iframe.src = "about:blank";
	update();
	els.homeInput.value = "";
	els.homeInput.focus();
}

// Pull the title/URL out of a tab's page (also catches pushState navigations).
function syncTab(tab) {
	if (!tab.url) return;
	if (tab.internal) {
		if (tab === activeTab) updateBar();
		renderTabs();
		return;
	}
	let direct = null;
	try {
		const href = tab.iframe.contentWindow.location.href;
		if (ownSitePage(href) === "other") direct = href;
	} catch {}
	if (direct || (tab.direct && !tab.frame)) {
		// A page from Jetstream's own site, loaded without the proxy.
		tab.direct = true;
		if (direct) tab.url = direct;
		try {
			const doc = tab.iframe.contentDocument;
			if (doc?.title) tab.title = doc.title;
			const icon = doc?.querySelector('link[rel~="icon"][href]')?.href;
			if (icon && !tab.iconTried.has(icon)) tab.icon = icon;
		} catch {}
		if (!tab.loading) recordHistory(tab.url, tab.title);
		if (tab === activeTab) updateBar();
		renderTabs();
		return;
	}
	if (!tab.frame) return;
	const real = realUrl(tab);
	if (real && real !== tab.url) {
		if (new URL(real).origin !== new URL(tab.url).origin) {
			tab.iconTried = new Set();
			tab.icon = proxiedIcon(real);
		}
		tab.url = real;
	}
	try {
		const doc = tab.iframe.contentDocument;
		if (doc?.title) tab.title = doc.title;
		// Prefer the icon the page itself declares (already rewritten to go through the proxy).
		const declared = [...(doc?.querySelectorAll('link[rel~="icon"][href]') || [])]
			.map((l) => l.href)
			.filter((h) => h.startsWith(location.origin));
		const best = nextIcon(tab.url, declared.reverse(), tab.iconTried);
		if (best && declared.includes(best) && best !== tab.icon) tab.icon = best;
	} catch {}
	if (!tab.loading) recordHistory(tab.url, tab.title);
	if (tab === activeTab) updateBar();
	renderTabs();
}
setInterval(() => {
	tabs.forEach(syncSound); // first, so a muted tab stays muted in the background too
	if (!document.hidden) tabs.forEach(syncTab);
}, 1000);

function updateBar() {
	const tab = activeTab;
	if (!tab) return;
	if (document.activeElement !== els.barInput) els.barInput.value = tab.url || "";
	// The tab's title is always the disguise (see applyCloak).
	els.progress.classList.toggle("on", !!tab.loading);
	const saved = tab.url && !tab.internal && shortcuts.some((s) => s.url === tab.url);
	els.star.classList.toggle("on", !!saved);
	els.star.hidden = !tab.url || !!tab.internal;
	const zoom = Math.round(zoomOf(tab) * 100);
	$("btn-zoom").hidden = !tab.url || zoom === 100;
	$("btn-zoom").textContent = zoom + "%";
}

// A hidden tab's page is display:none (so it stops drawing), and Chrome forgets a page's scroll
// positions then. Remember them (the page and any scrolled box inside it) and put them back.
function saveScroll(tab) {
	tab.scroll = null;
	try {
		const doc = tab.iframe.contentDocument;
		if (!doc) return;
		const list = [];
		for (const el of doc.querySelectorAll("*")) if (el.scrollTop || el.scrollLeft) list.push([el, el.scrollTop, el.scrollLeft]);
		tab.scroll = { doc, list };
	} catch {}
}
function restoreScroll(tab) {
	const saved = tab.scroll;
	tab.scroll = null;
	try {
		if (!saved || tab.iframe.contentDocument !== saved.doc) return; // the page changed meanwhile
		for (const [el, top, left] of saved.list) if (el.isConnected) el.scrollTo({ top, left, behavior: "instant" });
	} catch {}
}

// Show the active tab's page, or the start page if it has none.
function update() {
	const pair = shownPair();
	const shown = pair || [activeTab];
	for (const t of tabs) {
		const hide = !shown.includes(t) || !t.url;
		if (hide === t.iframe.hidden) continue;
		if (hide) saveScroll(t);
		t.iframe.hidden = hide;
		if (!hide) restoreScroll(t);
	}
	els.home.hidden = !shown.some((t) => !t.url);
	syncDevClose();
	if (!els.home.hidden) renderRecent(), tickClock();
	else closeCustomize(false);
	layoutSplit(pair);
	markDock();
	updateBar();
	updateLoader();
	renderTabs();
	applyBackground();
	saveOpenTabs();
}

// Saved as { url, pinned, island }. Pinned tabs always come back; the rest only with "Reopen tabs".
function saveOpenTabs() {
	const list = tabs.filter((t) => (t.url || t.opening) && t.internal !== "source" && (t.pinned || !t.internal)).map((t) => {
		const i = islands.get(t.island);
		return { url: t.opening || t.url, pinned: t.pinned || undefined, island: i && { id: i.id, name: i.name, color: i.color, collapsed: i.collapsed, auto: i.auto } };
	});
	localStorage.setItem("jetstream:tabs", JSON.stringify(list));
}

// ---------- Pinned tabs and tab islands ----------
// Pinned tabs sit first, as icons only. An island is a run of tabs that belong together, with a
// colour, an optional name, and a handle that folds it up. tab.island holds the island's id.
const ISLAND_COLORS = ["#4f9cff", "#34c77b", "#f5a524", "#f0568c", "#a275ff", "#22c3d6", "#ff7a45", "#a3b1c2"];
const islands = new Map(); // id -> { id, name, color, collapsed, auto }
const inIsland = (id) => tabs.filter((t) => t.island === id);

function createIsland(props = {}) {
	const id = props.id && !islands.has(props.id) ? props.id : "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
	// The least used colour, so neighbouring islands look different.
	const used = [...islands.values()].map((i) => i.color);
	const color = ISLAND_COLORS.slice().sort((a, b) => used.filter((c) => c === a).length - used.filter((c) => c === b).length)[0];
	const island = { name: "", color, collapsed: false, auto: false, ...props, id };
	islands.set(id, island);
	return island;
}

function placeTab(tab, opener, near) {
	if (opener && !opener.pinned && settings.autoIslands && tabs.includes(opener)) {
		opener.island ||= createIsland({ auto: true }).id;
		tab.island = opener.island;
		return tabs.splice(tabs.lastIndexOf(inIsland(opener.island).pop()) + 1, 0, tab);
	}
	if (near && !near.pinned && tabs.includes(near)) {
		tab.island = near.island;
		return tabs.splice(tabs.indexOf(near) + 1, 0, tab);
	}
	tabs.push(tab);
}

// Keeps the order right: pinned tabs first, each island's tabs together. Empty islands go, and so
// do automatic ones down to a single tab.
function tidyTabs() {
	for (const t of tabs) if (t.pinned || !islands.has(t.island)) t.island = null;
	for (const i of [...islands.values()]) {
		const members = inIsland(i.id);
		if (members.length > (i.auto && !i.name ? 1 : 0)) continue;
		for (const t of members) t.island = null;
		islands.delete(i.id);
	}
	const list = tabs.filter((t) => t.pinned);
	for (const t of tabs) {
		if (list.includes(t)) continue;
		list.push(...(t.island ? inIsland(t.island) : [t]));
	}
	if (list.some((t, i) => t !== tabs[i])) tabs = list;
}
function tabsChanged() {
	renderTabs();
	saveOpenTabs();
}

function pinTab(tab, on = !tab.pinned) {
	if (on && !tab.url) return flashTip("Open a page first, then pin its tab.");
	tab.pinned = on;
	tab.island = null;
	tabsChanged();
}
function groupTabs(list, id) {
	id ||= createIsland().id;
	for (const t of list) {
		t.pinned = false;
		t.island = id;
	}
	tabsChanged();
	return islands.get(id);
}
function leaveIsland(tab) {
	// Goes just after its old island.
	const last = inIsland(tab.island).filter((t) => t !== tab).pop();
	tab.island = null;
	if (last) moveTabs([tab], last, true);
	tabsChanged();
}
function ungroup(id) {
	for (const t of inIsland(id)) t.island = null;
	tabsChanged();
}
function foldIsland(id) {
	const i = islands.get(id);
	if (!i) return;
	i.collapsed = !i.collapsed;
	tabsChanged();
}
const islandLabel = (i) => i.name || `Island with ${clip(inIsland(i.id)[0]?.title || "tabs", 22)}`;

let editingIsland = null;
function editIsland(id) {
	const i = islands.get(id);
	if (!i) return;
	editingIsland = id;
	$("island-name").value = i.name;
	$("island-colors").innerHTML = ISLAND_COLORS.map((c, n) =>
		`<label style="--ic:${c}"><input type="radio" name="island-color" value="${c}" aria-label="Colour ${n + 1}"${c === i.color ? " checked" : ""} /></label>`).join("");
	$("island-dialog").returnValue = "";
	$("island-dialog").showModal();
	$("island-name").select();
}
$("island-dialog").addEventListener("close", () => {
	const i = islands.get(editingIsland);
	if (!i || $("island-dialog").returnValue !== "save") return;
	i.name = $("island-name").value.trim();
	i.color = $("island-colors").querySelector("input:checked")?.value || i.color;
	tabsChanged();
});

// Moves tabs to just before or after another one.
function moveTabs(list, ref, after) {
	if (list.includes(ref)) return;
	const rest = tabs.filter((t) => !list.includes(t));
	rest.splice(ref ? rest.indexOf(ref) + (after ? 1 : 0) : rest.length, 0, ...list);
	tabs = rest;
}

// Dragging: a tab between others moves it there (joining their island, or the pinned tabs), a tab
// onto the middle of another makes an island of the two, and a handle moves the whole island.
let dragged = null; // { tab } or { island }
const dropMark = document.createElement("div");
dropMark.id = "drop-mark";
dropMark.hidden = true;
document.body.appendChild(dropMark);
function dropSpot(e) {
	const el = e.target.closest?.(".tab, .island-h");
	const upright = getComputedStyle(els.tabs).flexDirection === "column";
	if (!el) {
		// Past the last tab means the end; in a gap between tabs, keep the last spot.
		const end = els.tabs.lastElementChild.getBoundingClientRect();
		return (upright ? e.clientY > end.bottom : e.clientX > end.right) ? { end: true } : dragged.spot || null;
	}
	const r = el.getBoundingClientRect();
	const at = upright ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width;
	if (el.matches(".island-h")) return { el, r, upright, island: el.dataset.island, after: false };
	const tab = tabFromEl(el);
	const upright2 = upright && !tab.pinned; // pinned tabs run left to right even in the sidebar
	const pos = upright && tab.pinned ? (e.clientX - r.left) / r.width : at;
	const canJoin = dragged.tab && dragged.tab !== tab && !tab.pinned && !tab.island;
	return { el, r, upright: upright2, tab, after: pos > 0.5, onto: canJoin && pos > 0.3 && pos < 0.7 };
}
function showDropMark(s) {
	els.tabs.querySelector(".drop-onto")?.classList.remove("drop-onto");
	if (s?.onto) s.el.classList.add("drop-onto");
	dropMark.hidden = !s || s.end || s.onto;
	if (dropMark.hidden) return;
	const { r } = s;
	Object.assign(dropMark.style, s.upright
		? { left: r.left + "px", top: (s.after ? r.bottom : r.top) - 1 + "px", width: r.width + "px", height: "3px" }
		: { left: (s.after ? r.right : r.left) - 1 + "px", top: r.top + "px", width: "3px", height: r.height + "px" });
}
function dropAt(s) {
	if (dragged.island) {
		const list = inIsland(dragged.island);
		if (s.end) moveTabs(list, null);
		else {
			// Whole islands go around other islands and after the pinned tabs, never inside them.
			const id = s.island || s.tab.island;
			if (id === dragged.island) return;
			const group = id ? inIsland(id) : [s.tab];
			moveTabs(list, s.after ? group.at(-1) : group[0], s.after);
		}
		return;
	}
	const { tab } = dragged;
	if (s.tab === tab) return;
	if (s.end) {
		tab.pinned = false;
		tab.island = null;
		return moveTabs([tab], null);
	}
	if (s.onto) {
		moveTabs([tab], s.tab, true);
		return void groupTabs([s.tab, tab]);
	}
	const ref = s.tab || inIsland(s.island).find((t) => t !== tab);
	if (!ref) return;
	if (ref.pinned && !tab.url) return flashTip("Open a page first, then pin its tab.");
	moveTabs([tab], ref, s.after);
	tab.pinned = ref.pinned;
	tab.island = ref.island;
}
function endDrag() {
	dragged = null;
	showDropMark(null);
	document.documentElement.classList.remove("dragging-tab");
}
els.tabs.addEventListener("dragstart", (e) => {
	const el = e.target.closest?.(".tab, .island-h");
	if (!el) return;
	dragged = el.matches(".tab") ? { tab: tabFromEl(el) } : { island: el.dataset.island };
	e.dataTransfer.effectAllowed = "move";
	e.dataTransfer.setData("text/plain", (dragged.tab && pageAddress(dragged.tab)) || "[jetstream]");
	document.documentElement.classList.add("dragging-tab");
});
$("tabstrip").addEventListener("dragover", (e) => {
	if (!dragged) return;
	e.preventDefault();
	e.dataTransfer.dropEffect = "move";
	showDropMark((dragged.spot = dropSpot(e)));
});
$("tabstrip").addEventListener("dragleave", (e) => {
	if (dragged && !$("tabstrip").contains(e.relatedTarget)) showDropMark(null);
});
$("tabstrip").addEventListener("drop", (e) => {
	if (!dragged) return;
	e.preventDefault();
	const spot = dropSpot(e);
	if (spot) dropAt(spot);
	endDrag();
	tabsChanged();
});
els.tabs.addEventListener("dragend", () => {
	if (!dragged) return;
	endDrag();
	renderTabs(); // anything that changed while dragging
});
// More tabs than fit: the wheel scrolls them sideways.
els.tabs.addEventListener("wheel", (e) => {
	if (els.tabs.scrollWidth <= els.tabs.clientWidth || e.deltaX) return;
	els.tabs.scrollLeft += e.deltaY;
	e.preventDefault();
}, { passive: false });

const TAB_GLASS = { bezel: 10, refract: false, specular: 0.6, tint: "rgba(255, 255, 255, 0.06)" };
let lastTabsHtml = null, lastShownTab = null;
function renderTabs() {
	if (dragged) return; // redrawing would drop the tab being dragged; dragend does it
	tidyTabs();
	const iconOf = (t, cls) => {
		const page = t.internal && INTERNAL_PAGES[t.internal];
		return page ? ICONS[page.icon] : t.icon ? `<img class="${cls}" alt="" draggable="false" src="${t.icon}" />` : ICONS.globe;
	};
	const tabHtml = (t) => {
		const icon = iconOf(t, "fav");
		const title = escapeHtml(t.title);
		const inSplit = splitPair?.includes(t) ? (t === splitPair[0] ? " split split-l" : " split split-r") : "";
		return `<div class="tab${t === activeTab ? " active" : ""}${t.loading ? " loading" : ""}${t.pinned ? " pinned" : ""}${inSplit}" role="tab" aria-selected="${t === activeTab}" draggable="true" data-id="${t.id}" title="${title}${t.pinned ? " (pinned)" : ""}">
			${icon}<span class="title">${title}</span>
			${t.muted || t.audible ? `<button class="snd" aria-label="${t.muted ? "Unmute" : "Mute"} tab" title="${t.muted ? "Unmute" : "Mute"} tab">${t.muted ? ICONS.muted : ICONS.sound}</button>` : ""}${t.pinned ? "" : `<button class="close" aria-label="Close tab">${ICONS.close}</button>`}
		</div>`;
	};
	const islandHtml = (i) => {
		const members = inIsland(i.id);
		// A folded island still shows the tab you're on.
		const shown = i.collapsed ? members.filter((t) => t === activeTab) : members;
		const name = escapeHtml(i.name), label = `${name || "Tab island"}, ${members.length} tab${members.length === 1 ? "" : "s"}`;
		const icons = i.collapsed && !name ? members.filter((t) => t !== activeTab).slice(0, 3).map((t) => iconOf(t, "mini")).join("") : "";
		return `<div class="island${i.collapsed ? " collapsed" : ""}" role="group" aria-label="${label}" style="--ic:${escapeHtml(i.color)};--n:${shown.length}${name ? ";--h:72px" : ""}">
			<button class="island-h" type="button" draggable="true" data-island="${escapeHtml(i.id)}" aria-expanded="${!i.collapsed}" aria-label="${label}" title="${label}. Click to ${i.collapsed ? "open" : "fold"}, right-click for more">
				<i></i>${name ? `<span class="island-name">${name}</span>` : icons}${i.collapsed ? `<b>${members.length}</b>` : ""}
			</button>${shown.map(tabHtml).join("")}</div>`;
	};
	const pins = tabs.filter((t) => t.pinned);
	let html = pins.length ? `<div class="pins">${pins.map(tabHtml).join("")}</div>` : "";
	const done = new Set();
	for (const t of tabs) {
		if (t.pinned || done.has(t.island)) continue;
		if (t.island) done.add(t.island);
		html += t.island ? islandHtml(islands.get(t.island)) : tabHtml(t);
	}
	// Compared with what was last drawn (the glass adds classes and styles to the live elements).
	if (lastTabsHtml !== html) {
		lastTabsHtml = html;
		for (const el of els.tabs.querySelectorAll(".tab")) LiquidGlass.detach(el);
		els.tabs.innerHTML = html;
		// Liquid glass rim on each tab (no per-frame filter, so any number of tabs stays cheap).
		for (const el of els.tabs.querySelectorAll(".tab")) LiquidGlass.attach(el, TAB_GLASS);
		els.tabs.querySelectorAll("img.mini").forEach((img) => img.addEventListener("error", () => img.remove()));
		els.tabs.querySelectorAll("img.fav").forEach((img) => {
			const t = tabFromEl(img.closest(".tab"));
			img.addEventListener("load", () => t?.url && rememberIcon(t.url, img.getAttribute("src"), true));
			img.addEventListener("error", () => {
				// Try the next icon source; show a globe once they've all failed.
				if (!t) return;
				const bad = img.getAttribute("src");
				t.iconTried.add(bad);
				if (t.url) rememberIcon(t.url, bad, false);
				t.icon = t.url ? nextIcon(t.url, [], t.iconTried) : null;
				renderTabs();
			});
		});
	}
	if (lastShownTab !== activeTab) {
		lastShownTab = activeTab;
		els.tabs.querySelector(".tab.active")?.scrollIntoView({ block: "nearest", inline: "nearest" });
	}
}

const tabFromEl = (el) => tabs.find((t) => t.id === +el.dataset.id);
els.tabs.addEventListener("click", (e) => {
	const handle = e.target.closest(".island-h");
	if (handle) return foldIsland(handle.dataset.island);
	const el = e.target.closest(".tab");
	if (!el) return;
	if (e.target.closest(".snd")) muteTab(tabFromEl(el));
	else if (e.target.closest(".close")) closeTab(tabFromEl(el));
	else selectTab(tabFromEl(el));
});
els.tabs.addEventListener("auxclick", (e) => {
	const el = e.target.closest(".tab");
	if (e.button === 1 && el) closeTabUnlessPinned(tabFromEl(el));
});
els.tabs.addEventListener("dblclick", (e) => {
	const el = e.target.closest(".tab");
	if (el && !e.target.closest("button")) duplicateTab(tabFromEl(el));
});
function duplicateTab(tab) {
	if (tab?.url) newTab(tab.url, { near: tab });
}

// ---------- Side dock ----------
// A column of round buttons on the window's edge, in liquid glass. Each one presses the matching
// toolbar button, so it does exactly what that button does; the page you're on is highlighted.
// The arrow slides the dock away to a small handle (remembered).
const DOCK_ITEMS = [
	{ btn: "btn-home", label: "Start page", page: "home" },
	{ btn: "btn-games", label: "Games", page: "games" },
	{ btn: "btn-emulators", label: "Emulators", page: "emulators" },
	{ btn: "btn-ai", label: "AI", page: "ai" },
	{ btn: "btn-chat", label: "Chat", page: "chat" },
	{ btn: "btn-history", label: "History", page: "history" },
	{ btn: "btn-vpn", label: "VPN" },
	{ btn: "btn-settings", label: "Settings", page: "settings" },
];
const dockWrap = $("dock-wrap");
const dockEl = $("dock");
dockEl.innerHTML = DOCK_ITEMS.filter((d) => $(d.btn)).map((d) => {
	const src = $(d.btn);
	const kbd = (src.title.match(/\(([^)]+)\)/) || [])[1];
	return `<button type="button" class="dock-btn" data-btn="${d.btn}" data-page="${d.page || ""}" aria-label="${d.label}" title="${d.label}${kbd ? ` (${kbd})` : ""}">${src.querySelector("svg").outerHTML}</button>`;
}).join("");
dockEl.addEventListener("click", (e) => {
	const b = e.target.closest(".dock-btn");
	if (b) $(b.dataset.btn).click();
});
let dockCollapsed = localStorage.getItem("jetstream:dockcollapsed") === "1";
$("dock-toggle").addEventListener("click", () => {
	dockCollapsed = !dockCollapsed;
	localStorage.setItem("jetstream:dockcollapsed", dockCollapsed ? "1" : "");
	applyDock();
});
function applyDock() {
	const side = settings.dock === "left" ? "left" : settings.dock === "off" ? null : "right";
	dockWrap.hidden = !side;
	if (!side) return;
	dockWrap.dataset.side = side;
	dockWrap.classList.toggle("collapsed", dockCollapsed);
	const t = $("dock-toggle");
	t.title = t.ariaLabel = dockCollapsed ? "Show the side dock" : "Hide the side dock";
	markDock();
}
function markDock() {
	if (dockWrap.hidden || !activeTab) return;
	const here = activeTab.internal || (activeTab.url ? "" : "home");
	for (const b of dockEl.children) b.classList.toggle("on", !!here && b.dataset.page === here);
}
LiquidGlass.attach(dockEl, { bezel: 16, thickness: 40, specular: 0.5, tint: "rgba(8, 12, 20, 0.3)" });
LiquidGlass.attach($("dock-toggle"), { bezel: 10, refract: false, specular: 0.5, tint: "rgba(8, 12, 20, 0.3)" });

// ---------- Split view ----------
// Two tabs side by side. splitPair is [left, right]; it shows whenever one of them is the active
// tab (picking another tab shows that one alone, and picking either half brings the split back).
// Clicking inside a half makes it the active tab, so the address bar and buttons act on it.
let splitPair = null;
let splitRatio = Math.min(0.8, Math.max(0.2, +localStorage.getItem("jetstream:splitratio") || 0.5));
const divider = $("split-divider");

function shownPair() {
	if (!splitPair) return null;
	if (!splitPair.every((t) => tabs.includes(t))) {
		splitPair = null;
		return null;
	}
	// Too narrow for two pages: show the active one alone until the window is wider again.
	if (innerWidth < SPLIT_MIN_WIDTH) return null;
	return splitPair.includes(activeTab) ? splitPair : null;
}
const SPLIT_MIN_WIDTH = 700;
let splitShown = false;
addEventListener("resize", () => {
	if (splitPair && !!shownPair() !== splitShown) update();
});

function layoutSplit(pair) {
	splitShown = !!pair;
	els.viewport.classList.toggle("split", !!pair);
	$("btn-split").classList.toggle("on", !!pair);
	for (const t of tabs) {
		t.iframe.style.left = t.iframe.style.width = "";
		t.iframe.classList.remove("pane-active");
	}
	els.home.style.left = els.home.style.width = "";
	divider.hidden = !pair;
	if (!pair) return;
	const half = 3; // half the gap the divider sits in, in px
	const place = (t, from, size, edge) => {
		const el = t.url ? t.iframe : els.home;
		el.style.left = `calc(${from * 100}% + ${edge ? half : 0}px)`;
		el.style.width = `calc(${size * 100}% - ${half}px)`;
		if (t.url) t.iframe.classList.toggle("pane-active", t === activeTab);
	};
	place(pair[0], 0, splitRatio, false);
	place(pair[1], splitRatio, 1 - splitRatio, true);
	els.home.classList.toggle("pane-active", !pair.find((t) => !t.url) ? false : pair.find((t) => !t.url) === activeTab);
	divider.style.left = `calc(${splitRatio * 100}% - ${half}px)`;
}

// Split the active tab with another one: the tab you used last, or a new tab if there's no other.
function splitWith(other) {
	if (!other || other === activeTab) {
		other = tabs.filter((t) => t !== activeTab).sort((a, b) => (b.lastActive || 0) - (a.lastActive || 0))[0];
	}
	if (!other) other = newTab(null, { background: true });
	splitPair = [activeTab, other];
	update();
}
function unsplit() {
	splitPair = null;
	update();
}
function toggleSplit() {
	if (shownPair()) return unsplit();
	if (innerWidth < SPLIT_MIN_WIDTH) return flashTip("Make the window wider to use split view.");
	splitWith();
}

// Dragging the divider resizes the halves (20% to 80%). The pages ignore the mouse meanwhile, or
// they'd swallow the drag.
divider.addEventListener("pointerdown", (e) => {
	e.preventDefault();
	divider.setPointerCapture(e.pointerId);
	els.viewport.classList.add("dragging");
	const move = (ev) => {
		const r = els.viewport.getBoundingClientRect();
		splitRatio = Math.min(0.8, Math.max(0.2, (ev.clientX - r.left) / r.width));
		layoutSplit(shownPair());
	};
	const up = () => {
		divider.removeEventListener("pointermove", move);
		divider.removeEventListener("pointerup", up);
		divider.removeEventListener("pointercancel", up);
		els.viewport.classList.remove("dragging");
		localStorage.setItem("jetstream:splitratio", String(splitRatio));
	};
	divider.addEventListener("pointermove", move);
	divider.addEventListener("pointerup", up);
	divider.addEventListener("pointercancel", up);
});
divider.addEventListener("dblclick", () => {
	splitRatio = 0.5;
	localStorage.setItem("jetstream:splitratio", "0.5");
	layoutSplit(shownPair());
});
// Clicking the start page half of a split makes that tab active.
els.home.addEventListener("pointerdown", () => {
	const pair = shownPair();
	const homeTab = pair?.find((t) => !t.url);
	if (homeTab && homeTab !== activeTab) selectTab(homeTab);
});

// ---------- Toolbar ----------

const tabHistory = (tab) => tab.iframe.contentWindow?.history;
$("tab-new").addEventListener("click", () => newTab());
$("btn-back").addEventListener("click", () => activeTab.url && tabHistory(activeTab)?.back());
$("btn-fwd").addEventListener("click", () => activeTab.url && tabHistory(activeTab)?.forward());
$("btn-reload").addEventListener("click", reloadActive);
$("btn-home").addEventListener("click", () => goHome(activeTab));
$("btn-split").addEventListener("click", () => toggleSplit());
$("btn-full").addEventListener("click", () => (activeTab.url ? activeTab.iframe : document.documentElement).requestFullscreen?.());
$("btn-settings").addEventListener("click", () => openInternal("settings"));
$("btn-history").addEventListener("click", () => openInternal("history"));
$("btn-games").addEventListener("click", () => openInternal("games"));
$("btn-ai").addEventListener("click", () => openInternal("ai"));
$("btn-chat").addEventListener("click", () => openInternal("chat"));
$("btn-emulators").addEventListener("click", () => openInternal("emulators"));
// Start page: links to Jetstream's pages along the bottom edge
$("quick").addEventListener("click", (e) => {
	const chip = e.target.closest(".chip[data-page]");
	if (chip) openInternal(chip.dataset.page);
});
$("btn-vpn").addEventListener("click", openVpn);
els.star.addEventListener("click", toggleShortcutForActive);

// ---------- VPN ----------
// Every proxied page reaches the web through one Wisp relay server, so sites see the relay's
// address instead of yours. The VPN panel shows which one is in use and lets you switch.

// A country-code badge (Windows doesn't draw flag emoji).
const flag = (cc) => cc ? `<span class="cc">${escapeHtml(cc)}</span>` : "🌐";
const serverInfo = (url) => VPN_SERVERS.find((s) => s.url === url) || { url, name: "Your server", city: "", country: "" };
const pings = new Map(); // url -> ms, or null when it didn't answer

function updateVpnButton() {
	const b = $("btn-vpn");
	const on = !!wispInUse;
	b.classList.toggle("on", on);
	const s = on && serverInfo(wispInUse);
	b.title = on ? `VPN on: ${s.city ? s.city + ", " + s.country : s.name}` : "VPN (connecting…)";
}

function renderVpn() {
	const cur = wispInUse && serverInfo(wispInUse);
	$("vpn-state").innerHTML = cur
		? `<span class="vpn-dot"></span><div><b>Connected</b><small>Sites see you in ${escapeHtml(cur.city ? `${cur.city}, ${cur.country}` : "your server's location")} · ${escapeHtml(cur.name)}</small></div><span class="vpn-flag">${flag(cur.country)}</span>`
		: `<span class="vpn-dot off"></span><div><b>Connecting…</b><small>Picking the best server.</small></div>`;
	const ping = (url) => {
		if (!pings.has(url)) return `<span class="ping">…</span>`;
		const ms = pings.get(url);
		return ms == null ? `<span class="ping bad">Down</span>` : `<span class="ping ${ms < 250 ? "good" : ms < 600 ? "ok" : "slow"}">${ms} ms</span>`;
	};
	const row = (url, icon, title, sub, right) => {
		const picked = (settings.wisp || "") === url;
		return `<button type="button" class="vpn-row${picked ? " picked" : ""}" data-url="${escapeHtml(url)}" ${url && pings.get(url) === null ? "disabled" : ""}>
			<span class="vpn-ico">${icon}</span><span class="grow"><b>${escapeHtml(title)}</b><small>${escapeHtml(sub)}</small></span>${right}<span class="tick">${picked ? "✓" : ""}</span></button>`;
	};
	const custom = settings.wisp && !VPN_SERVERS.some((s) => s.url === settings.wisp) ? settings.wisp : null;
	$("vpn-list").innerHTML =
		row("", "⚡", "Automatic", "The first working server, fastest for most people", "") +
		VPN_SERVERS.map((s) => row(s.url, flag(s.country), `${s.city}, ${s.country}`, s.name, ping(s.url))).join("") +
		(custom ? row(custom, "🔧", "Your server", custom, ping(custom)) : "");
}

async function measurePings() {
	const list = [...new Set([...WISP_SERVERS, settings.wisp].filter(Boolean))];
	await Promise.all(list.map((url) => probeWisp(url, 5000)
		.then((r) => pings.set(url, r.ms), () => pings.set(url, null))
		.finally(() => $("vpn-dialog").open && renderVpn())));
}

function openVpn() {
	renderVpn();
	$("vpn-dialog").showModal();
	measurePings();
}

$("vpn-list").addEventListener("click", async (e) => {
	const b = e.target.closest(".vpn-row");
	if (!b || b.disabled || b.dataset.url === (settings.wisp || "")) return;
	wispInUse = null;
	updateVpnButton();
	await updateSettings({ wisp: b.dataset.url, wispPicked: true });
	if (!controller) await ensureBooted().catch(() => {});
	updateVpnButton();
	renderVpn();
	// Pages already open keep their old connection; reload the current one through the new server.
	if (activeTab.url) reloadActive();
});
$("vpn-more").addEventListener("click", () => {
	$("vpn-dialog").close();
	openInternal("settings");
});

function reloadActive() {
	const tab = activeTab;
	if (!tab.url) return;
	tab.loading = true;
	updateBar();
	try {
		tab.iframe.contentWindow.location.reload();
	} catch {
		tab.frame?.reload();
	}
}

function toggleShortcutForActive() {
	const tab = activeTab;
	if (!tab.url || tab.internal) return;
	const i = shortcuts.findIndex((s) => s.url === tab.url);
	if (i >= 0) shortcuts.splice(i, 1);
	else shortcuts.push({ name: (tab.title || new URL(tab.url).hostname).slice(0, 24), url: tab.url });
	saveShortcuts();
	renderShortcuts();
	updateBar();
}

els.barInput.addEventListener("focus", () => {
	els.barInput.select();
	preconnect();
});
$("btn-zoom").addEventListener("click", () => stepZoom(activeTab, 0));
els.barForm.addEventListener("submit", (e) => {
	e.preventDefault();
	els.barInput.blur();
	navigate(activeTab, els.barInput.value);
});
els.homeForm.addEventListener("submit", (e) => {
	e.preventDefault();
	navigate(activeTab, els.homeInput.value);
});

// ---------- Address suggestions ----------
// While you type an address or search: open tabs, Jetstream's pages, shortcuts and history that
// match. Looked up here only; nothing typed is sent anywhere until you press Enter.
const suggestEl = $("suggest");
let suggestions = [], suggestAt = -1, suggestFor = null, suggestTyped = "";

const bareUrl = (url) => url.replace(/^[a-z]+:\/\/(www\.)?/i, "").replace(/\/$/, "");
function findSuggestions(text) {
	const words = text.toLowerCase().split(/\s+/).filter(Boolean);
	if (!words.length) return [];
	const found = new Map(); // address -> suggestion
	const add = (kind, url, title, bonus, tab) => {
		const bare = bareUrl(url).toLowerCase(), name = (title || "").toLowerCase();
		if (!words.every((w) => bare.includes(w) || name.includes(w))) return;
		// Addresses and names that start with the text come first.
		const score = bonus + (bare.startsWith(words[0]) ? 40 : 0) + (name.startsWith(words[0]) ? 20 : 0) - Math.min(bare.length, 80) / 8;
		const key = bareUrl(url);
		const old = found.get(key);
		if (!old) found.set(key, { kind, url, title, tab, score });
		else old.score = Math.max(old.score, score) + 2; // visited more than once
	};
	for (const t of tabs) if (t !== activeTab && t.url && t.internal !== "source") add("tab", pageAddress(t), t.title, 30, t);
	for (const [name, p] of Object.entries(INTERNAL_PAGES)) if (name !== "source") add("page", `jetstream://${name}`, p.title, 15);
	for (const s of shortcuts) add("shortcut", s.url, s.name, 20);
	visits.forEach((v, i) => add("history", v.url, v.title, Math.max(0, 10 - i / 50)));
	return [...found.values()].sort((a, b) => b.score - a.score).slice(0, 7);
}
function showSuggestions(input) {
	suggestFor = input;
	suggestTyped = input.value;
	suggestAt = -1;
	suggestions = settings.suggestions ? findSuggestions(input.value) : [];
	if (!suggestions.length) return hideSuggestions();
	const icon = { tab: "tab", page: "island", shortcut: "star", history: "clock" };
	suggestEl.innerHTML = suggestions.map((s, i) =>
		`<button type="button" role="option" id="sg-${i}" data-i="${i}" tabindex="-1" aria-selected="false"><span class="ic"><svg viewBox="0 0 24 24">${CTX_ICON[icon[s.kind]]}</svg></span>` +
		`<span class="lb">${escapeHtml(s.title || bareUrl(s.url))}<small>${escapeHtml(s.kind === "page" ? s.url : bareUrl(s.url))}</small></span>${s.kind === "tab" ? '<span class="kb">Switch to tab</span>' : ""}</button>`).join("");
	suggestEl.hidden = false;
	input.setAttribute("aria-expanded", "true");
	// Under the box, or above it when the box is at the bottom of the window.
	const r = input.form.getBoundingClientRect();
	const up = r.bottom + suggestEl.offsetHeight + 8 > innerHeight && r.top > innerHeight / 2;
	const width = Math.min(Math.max(r.width, 320), innerWidth - 16);
	Object.assign(suggestEl.style, {
		width: width + "px",
		left: Math.max(8, Math.min(r.left, innerWidth - width - 8)) + "px",
		top: up ? "auto" : r.bottom + 6 + "px",
		bottom: up ? innerHeight - r.top + 6 + "px" : "auto",
	});
}
function hideSuggestions() {
	suggestEl.hidden = true;
	suggestions = [];
	suggestAt = -1;
	for (const el of [els.barInput, els.homeInput]) {
		el.setAttribute("aria-expanded", "false");
		el.removeAttribute("aria-activedescendant");
	}
}
function pickSuggestion(s) {
	const input = suggestFor;
	hideSuggestions();
	input.blur();
	if (s.tab && tabs.includes(s.tab)) {
		input.value = "";
		selectTab(s.tab);
	} else navigate(activeTab, s.url);
}
for (const input of [els.barInput, els.homeInput]) {
	input.addEventListener("input", (e) => e.isComposing || showSuggestions(input));
	input.addEventListener("blur", hideSuggestions);
	input.form.addEventListener("submit", hideSuggestions);
	input.addEventListener("keydown", (e) => {
		if (e.isComposing || e.altKey) return;
		if (e.key === "Escape") {
			if (!suggestEl.hidden) {
				input.value = suggestTyped;
				hideSuggestions();
			} else if (input === els.barInput) {
				input.blur();
				updateBar(); // back to the page's address
			} else return;
		} else if (suggestEl.hidden) return;
		else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
			// One past the end is the text you typed.
			const n = suggestions.length + 1;
			suggestAt = ((suggestAt + 1 + (e.key === "ArrowDown" ? 1 : -1) + n) % n) - 1;
			input.value = suggestAt < 0 ? suggestTyped : suggestions[suggestAt].url;
			[...suggestEl.children].forEach((b, i) => {
				b.classList.toggle("hot", i === suggestAt);
				b.setAttribute("aria-selected", i === suggestAt);
			});
			if (suggestAt < 0) input.removeAttribute("aria-activedescendant");
			else input.setAttribute("aria-activedescendant", "sg-" + suggestAt);
		} else if (e.key === "Enter" && suggestAt >= 0) pickSuggestion(suggestions[suggestAt]);
		else return;
		e.preventDefault();
	});
}
suggestEl.addEventListener("pointerdown", (e) => e.preventDefault()); // keeps the box focused
suggestEl.addEventListener("mousedown", (e) => e.preventDefault());
suggestEl.addEventListener("click", (e) => {
	const b = e.target.closest("button");
	if (b) pickSuggestion(suggestions[+b.dataset.i]);
});
window.addEventListener("resize", hideSuggestions);

// Warm up connections as soon as the user starts on a search.
els.homeInput.addEventListener("focus", () => preconnect());
els.homeInput.addEventListener("input", () => preconnect());

// ---------- about:blank cloak ----------
//
// Opens Jetstream inside an about:blank tab: the address bar and the history entry only ever say
// "about:blank". With "Hide from history" on, this tab then turns into an ordinary site (the
// panic page) with location.replace, which swaps out its history entry instead of adding one, so
// Back can't return to Jetstream either.

// The about:blank page we're running inside, if any (it's ours, so we can reach it).
function cloakHost() {
	try {
		if (window.top !== window && window.top.location.href === "about:blank") return window.top;
	} catch {}
	return null;
}

function openCloaked({ leave = settings.blankLeave } = {}) {
	if (cloakHost()) return true; // already inside one
	const w = window.open("about:blank", "_blank");
	if (!w || w.closed) return false;
	// The about:blank a pop-up opens with never counts as a real page load, and until a tab has had
	// one, Chromium makes every page load in its frames replace the last history entry: Back and
	// Forward had nothing to go to. Loading about:blank again (replacing, so it adds no entry) fixes
	// that; the address bar still says about:blank. Build the page once that load has happened.
	const first = w.document;
	w.location.replace("about:blank");
	const started = Date.now();
	const build = () => {
		let d;
		try {
			if (w.closed) return;
			d = w.document;
		} catch {
			return;
		}
		if ((d === first || d.readyState !== "complete") && Date.now() - started < 8000) return setTimeout(build, 20);
		fillCloak(w, d);
		if (leave) {
			// The original tab goes away: closed when the browser allows it (only tabs a script
			// opened), otherwise turned into an empty about:blank page. Replacing it keeps
			// Jetstream out of that tab's history.
			window.onbeforeunload = null;
			leaving = true;
			if (settings.leaveMode === "redirect") {
				// The original technique: the tab goes to a normal website (Google unless you set
				// your own). Replacing keeps Jetstream out of that tab's Back history.
				location.replace(safeLeaveUrl(settings.leaveUrl));
				return;
			}
			window.close();
			setTimeout(() => location.replace("about:blank"), 50);
		}
	};
	build();
	return true;
}

// Only real web addresses (a bare "example.com" gets https:// added); anything else falls back to Google.
function safeLeaveUrl(raw) {
	let v = String(raw || "").trim();
	if (v && !/^[a-z][a-z0-9+.-]*:/i.test(v)) v = "https://" + v;
	try {
		const u = new URL(v);
		if (u.protocol === "https:" || u.protocol === "http:") return u.href;
	} catch {}
	return "https://www.google.com";
}

function fillCloak(w, d) {
	d.title = settings.cloakTitle || "New Tab";
	const link = d.createElement("link");
	link.rel = "icon";
	// An empty data: icon stops the browser showing a globe or the real site's icon.
	link.href = settings.cloakIcon || "data:,";
	d.head.appendChild(link);
	const f = d.createElement("iframe");
	// Open tabs come back by themselves when "Reopen tabs" is on; otherwise carry over the current page.
	// A link opened straight into Jetstream (…/jetstream/#https://site) comes along too.
	const carry = initial || (!settings.restoreTabs && activeTab?.url && !activeTab.internal && !activeTab.pinned ? activeTab.url : null);
	f.src = location.href.split("#")[0] + (carry ? "#" + encodeURIComponent(carry) : "");
	f.allow = "fullscreen; autoplay; clipboard-read; clipboard-write; encrypted-media; picture-in-picture; gamepad";
	f.setAttribute("allowfullscreen", "");
	// The iframe sits above the spinner and is see-through until Jetstream paints its dark page over
	// it. Nothing here waits for an event: this code belongs to the original tab, which usually
	// navigates away (to the panic page) before Jetstream has loaded, and its event handlers and
	// timers stop working then. Waiting for "load" left slow devices on the spinner forever.
	f.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0;z-index:1;background:transparent";
	// Dark with a spinner until Jetstream has loaded inside, instead of a blank white tab.
	const style = d.createElement("style");
	style.textContent = `html,body{margin:0;height:100%;background:#0f1218;color-scheme:dark}
		.ring{position:fixed;z-index:0;top:50%;left:50%;width:38px;height:38px;margin:-19px;border-radius:50%;
		border:3px solid rgba(255,255,255,.1);border-top-color:${settings.accent || DEFAULTS.accent};animation:s .8s linear infinite}
		@keyframes s{to{transform:rotate(360deg)}}`;
	d.head.appendChild(style);
	const ring = d.createElement("div");
	ring.className = "ring";
	d.body.appendChild(ring);
	d.body.appendChild(f);
}
let leaving = false;

// Already in one: ours, or the launcher bookmark's (another site's about:blank, which we can't reach).
$("btn-cloak").hidden = window.top !== window;
// Inside the about:blank tab: Jetstream is up, so its spinner (underneath this frame) can go.
try {
	cloakHost()?.document.querySelector(".ring")?.remove();
} catch {}
$("btn-cloak").addEventListener("click", () => {
	if (!openCloaked()) alert("Pop-up blocked. Allow pop-ups for this site and try again.");
});

// Pop-ups need a click or key press. If the automatic cloak was blocked, ask for one and try again.
// Any click or key press counts, also inside a site you've opened, and it keeps trying until the
// browser lets the tab open.
let cloakOnGesture = null;
function cloakOnNextGesture() {
	const note = $("cloak-note");
	note.hidden = false;
	cloakOnGesture = () => {
		if (openCloaked()) {
			cloakOnGesture = null;
			note.hidden = true;
			return;
		}
		$("cloak-note-text").textContent =
			"Pop-ups are blocked for this site. Click the blocked pop-up icon at the right of the address bar, choose \"Always allow\", then click here again.";
	};
}
function onAnyGesture() {
	cloakOnGesture?.();
}
document.addEventListener("pointerdown", onAnyGesture, true);
document.addEventListener("keydown", onAnyGesture, true);

// ---------- Keyboard shortcuts & panic key ----------

function comboOf(e) {
	const parts = [];
	if (e.ctrlKey) parts.push("Ctrl");
	if (e.altKey) parts.push("Alt");
	if (e.shiftKey) parts.push("Shift");
	if (e.metaKey) parts.push("Meta");
	const k = e.key.length === 1 ? e.key.toUpperCase() : e.key;
	if (!["Control", "Alt", "Shift", "Meta"].includes(e.key)) parts.push(k);
	return parts.join("+");
}

function panic() {
	const url = settings.panicUrl || "https://www.google.com";
	leaving = true;
	try {
		window.top.location.replace(url);
	} catch {
		location.replace(url);
	}
}

function onKey(e) {
	if (settings.panicKey && comboOf(e) === settings.panicKey) {
		e.preventDefault();
		return panic();
	}
	// "/" on the start page jumps to the search box (unless you're already typing somewhere).
	if (e.key === "/" && !e.ctrlKey && !e.altKey && !e.metaKey && !els.home.hidden && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) && !document.activeElement?.isContentEditable) {
		e.preventDefault();
		closeCustomize(false);
		return els.homeInput.focus();
	}
	if (!e.altKey || e.ctrlKey || e.metaKey) return;
	const key = e.key.toLowerCase();
	const actions = {
		t: () => (e.shiftKey ? reopenClosed() : newTab()),
		q: lastTab,
		m: () => muteTab(activeTab),
		v: () => popOutVideo(activeTab),
		"=": () => stepZoom(activeTab, 1),
		"+": () => stepZoom(activeTab, 1),
		"-": () => stepZoom(activeTab, -1),
		0: () => stepZoom(activeTab, 0),
		w: () => closeTabUnlessPinned(activeTab),
		l: () => els.barInput.focus(),
		r: reloadActive,
		h: () => goHome(activeTab),
		d: toggleShortcutForActive,
		g: toggleLiquidGlass,
		s: () => toggleSplit(),
		",": () => openInternal("settings"),
		y: () => openInternal("history"),
		p: () => (e.shiftKey ? pinTab(activeTab) : openInternal("games")),
		i: () => (e.shiftKey ? toggleDevtools() : openInternal("ai")),
		c: () => openInternal("chat"),
		e: () => openInternal("emulators"),
		arrowleft: () => $("btn-back").click(),
		arrowright: () => $("btn-fwd").click(),
	};
	if (/^[1-9]$/.test(key)) {
		const t = key === "9" ? tabs[tabs.length - 1] : tabs[+key - 1];
		if (t) selectTab(t);
	} else if (actions[key]) {
		actions[key]();
	} else return;
	e.preventDefault();
}
window.addEventListener("keydown", onKey, true);
// Key presses inside a page don't reach this window, so listen inside each frame too.
function hookFrameKeys(iframe) {
	try {
		const w = iframe.contentWindow;
		if (!w || w.__jetKeys) return;
		w.__jetKeys = true;
		w.addEventListener("keydown", onKey, true);
		w.addEventListener("keydown", onAnyGesture, true);
		w.addEventListener("pointerdown", onAnyGesture, true);
	} catch {}
}

// Links that open a new window (target="_blank", middle-click) would open a browser tab at the
// proxy's own address, which isn't connected to the proxy and just shows Jetstream again.
// Open them as Jetstream tabs instead.
function hookFrameLinks(tab) {
	let w;
	try {
		w = tab.iframe.contentWindow;
		if (!w || w.__jetLinks || tab.internal) return;
		w.__jetLinks = true;
	} catch {
		return;
	}
	const linkFrom = (e) => {
		const a = e.target.closest?.("a[href]");
		if (!a) return null;
		const url = unproxy(a.href);
		return /^https?:/i.test(url) ? { a, url } : null;
	};
	w.document.addEventListener("click", (e) => {
		const hit = linkFrom(e);
		if (!hit || e.defaultPrevented) return;
		const target = (hit.a.getAttribute("target") || "").toLowerCase();
		// On a page from Jetstream's own site (loaded directly), send links to other sites through the proxy.
		if (tab.direct && !ownSitePage(hit.url) && !(e.ctrlKey || e.metaKey || e.shiftKey || (target && !["_self", "_parent", "_top"].includes(target)))) {
			e.preventDefault();
			e.stopPropagation();
			navigate(tab, hit.url);
			return;
		}
		// Links to Jetstream's own site can't go through the proxy; open them directly.
		if (ownSitePage(hit.url) && !(e.ctrlKey || e.metaKey || e.shiftKey || (target && !["_self", "_parent", "_top"].includes(target)))) {
			e.preventDefault();
			e.stopPropagation();
			navigate(tab, hit.url);
			return;
		}
		const wantsNew = e.ctrlKey || e.metaKey || e.shiftKey || (target && !["_self", "_parent", "_top"].includes(target));
		// YouTube links (in search results, say) open on the YouTube front-end.
		if (!wantsNew && youtubeAlt(hit.url)) {
			e.preventDefault();
			e.stopPropagation();
			navigate(tab, hit.url);
			return;
		}
		if (!wantsNew) return;
		e.preventDefault();
		e.stopPropagation();
		newTab(hit.url, { background: e.ctrlKey || e.metaKey, opener: tab });
	}, true);
	w.document.addEventListener("auxclick", (e) => {
		if (e.button !== 1) return;
		const hit = linkFrom(e);
		if (!hit) return;
		e.preventDefault();
		newTab(hit.url, { background: true, opener: tab });
	}, true);
}

// ---------- Right-click menu ----------
// A Chrome-style menu for pages, links, images, selected text and tabs. Text boxes keep the
// browser's own menu (spelling, paste), as does a page that shows its own menu (Google Docs,
// games), and holding Shift while right-clicking always gives the browser's menu.

const ctxEl = $("ctx");
const sourceStore = new Map(); // id -> { url, html } for "View page source" tabs
let nextSourceId = 1;
let ctxItems = [];

const CTX_ICON = {
	tab: '<path d="M4 6h16v13H4z" /><path d="M4 10h16" />',
	copy: '<rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />',
	save: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14" />',
	print: '<path d="M7 9V4h10v5M7 17H5a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2" /><path d="M7 14h10v6H7z" />',
	search: '<circle cx="11" cy="11" r="6" /><path d="M20 20l-4.5-4.5" />',
	translate: '<path d="M4 6h9M8.5 4v2M6 6c0 4 3 7 6 8M11 6c0 4-3 7-6 8" /><path d="M13 20l3.5-8 3.5 8M14.2 17.5h4.6" />',
	code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5" />',
	inspect: '<path d="M4 4h10M4 4v10M4 4l0 0" /><path d="M11 11l9 3.5-4 1.5-1.5 4z" />',
	link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />',
	image: '<rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="1.6" /><path d="M21 16l-5-5-8 8" />',
	close: '<path d="M6 6l12 12M18 6L6 18" />',
	dup: '<rect x="8" y="8" width="12" height="12" rx="2" /><path d="M4 16V6a2 2 0 0 1 2-2h10" />',
	split: '<rect x="3" y="4" width="18" height="16" rx="2" /><path d="M12 4v16" />',
	pin: '<path d="M9 4h6l-1 6 3 3v2H7v-2l3-3z" /><path d="M12 15v5" />',
	star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z" />',
	clock: '<circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />',
	sound: '<path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />',
	muted: '<path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" />',
	popout: '<rect x="3" y="5" width="18" height="14" rx="2" /><rect x="12" y="11.5" width="6.5" height="5" rx="1" />',
	zoom: '<circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5M8 11h6M11 8v6" />',
	island: '<rect x="2.5" y="7" width="19" height="10" rx="5" /><path d="M9 12h.01M15 12h.01" />',
	moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />',
	check: '<path d="M5 12.5l4.5 4.5L19 7.5" />',
};

function hideContextMenu() {
	if (ctxEl.hidden) return;
	ctxEl.hidden = true;
	ctxEl.innerHTML = "";
	ctxItems = [];
}

// items: [{ label, icon?, kbd?, run?, disabled? } | "-"]
function showContextMenu(items, x, y) {
	// No separators at the ends or twice in a row.
	const list = [];
	for (const it of items) {
		if (!it) continue;
		if (it === "-" && (!list.length || list[list.length - 1] === "-")) continue;
		list.push(it);
	}
	while (list[list.length - 1] === "-") list.pop();
	if (!list.length) return;
	ctxItems = list;
	ctxEl.innerHTML = list
		.map((it, i) => it === "-"
			? "<hr />"
			: `<button type="button" role="menuitem" data-i="${i}"${it.disabled ? " disabled" : ""}>` +
				`<span class="ic">${it.color ? `<i class="dot" style="background:${escapeHtml(it.color)}"></i>` : ""}${it.icon || it.checked ? `<svg viewBox="0 0 24 24">${CTX_ICON[it.checked ? "check" : it.icon] || ""}</svg>` : ""}</span>` +
				`<span class="lb">${escapeHtml(it.label)}</span>${it.kbd ? `<span class="kb">${escapeHtml(it.kbd)}</span>` : ""}</button>`)
		.join("");
	ctxEl.hidden = false;
	// Keep it on screen: flip left or up when it would run off the edge.
	const w = ctxEl.offsetWidth, h = ctxEl.offsetHeight;
	const vw = innerWidth, vh = innerHeight;
	ctxEl.style.left = Math.max(4, x + w > vw - 4 ? x - w : x) + "px";
	ctxEl.style.top = Math.max(4, y + h > vh - 4 ? Math.max(4, vh - h - 4) : y) + "px";
	ctxEl.focus({ preventScroll: true });
}
ctxEl.tabIndex = -1;
ctxEl.addEventListener("click", (e) => {
	const b = e.target.closest("button");
	if (!b || b.disabled) return;
	const it = ctxItems[+b.dataset.i];
	hideContextMenu();
	Promise.resolve()
		.then(() => it.run?.())
		.catch((err) => setStatus(String(err?.message || err), true));
});
ctxEl.addEventListener("contextmenu", (e) => e.preventDefault());
ctxEl.addEventListener("keydown", (e) => {
	const buttons = [...ctxEl.querySelectorAll("button:not(:disabled)")];
	const at = buttons.indexOf(document.activeElement);
	if (e.key === "Escape") hideContextMenu();
	else if (e.key === "ArrowDown") buttons[(at + 1) % buttons.length]?.focus();
	else if (e.key === "ArrowUp") buttons[(at - 1 + buttons.length) % buttons.length]?.focus();
	else if (e.key === "Home") buttons[0]?.focus();
	else if (e.key === "End") buttons[buttons.length - 1]?.focus();
	else return;
	e.preventDefault();
	e.stopPropagation();
});
// Anything else closes it: a click elsewhere (pages hook this too), losing focus, resizing.
document.addEventListener("pointerdown", (e) => {
	if (!ctxEl.contains(e.target)) hideContextMenu();
}, true);
window.addEventListener("blur", () => setTimeout(() => document.activeElement !== ctxEl && !ctxEl.contains(document.activeElement) && hideContextMenu(), 0));
window.addEventListener("resize", hideContextMenu);

const isEditable = (el) => !!el?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]');
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
const copyText = (text) => navigator.clipboard.writeText(text).then(() => setStatus("Copied."), () => setStatus("Couldn't copy.", true));

// The page's address as the user knows it (the real site, or the built-in page / own-site file).
function pageAddress(tab) {
	if (!tab?.url) return null;
	if (tab.internal) return tab.url;
	return realUrl(tab) || tab.url;
}

// The original HTML of a page: fetched again from inside it, so it goes through the proxy exactly
// like the page did (and isn't Scramjet's rewritten copy).
async function pageSource(tab) {
	const w = tab.iframe.contentWindow;
	if (tab.internal) return (await fetch(tab.iframe.contentWindow.location.href)).text();
	return (await w.fetch(pageAddress(tab))).text();
}

function download(blob, name) {
	const a = document.createElement("a");
	a.href = URL.createObjectURL(blob);
	a.download = name;
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
const fileName = (s, ext) => (String(s || "page").replace(/[\\/:*?"<>|]+/g, " ").trim().slice(0, 80) || "page") + ext;
function nameFromUrl(url, fallback) {
	try {
		const last = decodeURIComponent(new URL(url).pathname.split("/").pop() || "");
		if (last) return fileName(last, "");
	} catch {}
	return fallback;
}

async function viewSource(tab) {
	const url = pageAddress(tab);
	const html = await pageSource(tab);
	const id = nextSourceId++;
	sourceStore.set(id, { url, html });
	const t = newTab();
	t.internal = "source";
	t.url = "jetstream://source";
	t.title = "Source: " + (tab.title || url);
	t.loading = true;
	beginLoading(t);
	t.iframe.src = BASE + "pages/source.html#" + id;
	update();
}

// Fetch an image through the page that shows it (so it goes through the proxy).
async function fetchImage(tab, src) {
	const w = tab.iframe.contentWindow;
	const res = await (tab.internal || tab.direct ? fetch(src) : w.fetch(src));
	if (!res.ok) throw new Error("Couldn't download the picture.");
	return res.blob();
}
async function copyImage(tab, src) {
	const blob = await fetchImage(tab, src);
	// The clipboard only takes PNG everywhere; convert anything else.
	let png = blob;
	if (blob.type !== "image/png") {
		const bmp = await createImageBitmap(blob);
		const c = document.createElement("canvas");
		c.width = bmp.width;
		c.height = bmp.height;
		c.getContext("2d").drawImage(bmp, 0, 0);
		png = await new Promise((r) => c.toBlob(r, "image/png"));
	}
	await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
	setStatus("Picture copied.");
}

// ---------- Devtools (Eruda) ----------
// Chrome's own DevTools would inspect Jetstream, not the site. Eruda is a devtools panel that runs
// inside the page itself: Elements, Console, Network, Resources, Sources. It's added to a page the
// first time you open it there.
let erudaCode = null;
async function devtoolsIn(w) {
	if (!w.eruda) {
		erudaCode ||= fetch(BASE + "vendor/eruda/eruda.js").then((r) => {
			if (!r.ok) throw new Error("Couldn't load the devtools.");
			return r.text();
		});
		const code = await erudaCode;
		// Run it as the page's own code (a <script> pointing at Jetstream's site wouldn't get
		// through the proxy).
		new w.Function(code)();
	}
	if (!w.__jetEruda) {
		w.eruda.init({ defaults: { theme: "Dark", displaySize: 45, transparency: 1 } });
		w.__jetEruda = true;
		// Eruda's own gear button hides the panel but stays on the page. Hiding it that way
		// closes the devtools completely, like the Close devtools button.
		try {
			w.eruda._devTools.on("hide", () => w.__jetDevOpen && setTimeout(() => closeDevtools(w)));
		} catch {}
	}
	return w.eruda;
}
// Take the devtools off the page entirely (panel and gear button), and forget them, so the
// page is back to how it was. They're added again the next time you open them.
function closeDevtools(w = tabWindow(activeTab)) {
	try {
		w.eruda?.destroy();
	} catch {}
	w.__jetEruda = false;
	w.__jetDevOpen = false;
	syncDevClose();
}
// The "Close devtools" button over the page, shown while the devtools are open in this tab.
function syncDevClose() {
	let w;
	try {
		w = tabWindow(activeTab);
		$("dev-close").hidden = !w?.__jetDevOpen;
	} catch {
		$("dev-close").hidden = true;
	}
}
$("dev-close").addEventListener("click", () => closeDevtools());
// The window a tab shows: the site's frame, or Jetstream itself on the home page.
const tabWindow = (tab) => (tab?.url ? tab.iframe.contentWindow : window);
async function inspect(tab, el) {
	const w = tabWindow(tab);
	const eruda = await devtoolsIn(w);
	eruda.show();
	eruda.show("elements");
	w.__jetDevOpen = true;
	syncDevClose();
	if (el) {
		// The Elements panel needs a moment to draw before it can select a node.
		setTimeout(() => {
			try {
				eruda.get("elements").select(el);
			} catch {}
		}, 60);
	}
}
async function toggleDevtools() {
	const w = tabWindow(activeTab);
	if (w.__jetDevOpen) return closeDevtools(w);
	const eruda = await devtoolsIn(w);
	eruda.show();
	w.__jetDevOpen = true;
	syncDevClose();
}

// ---------- Force dark page ----------
// Turns a light site dark by inverting its colours (and turning pictures and videos back, so they
// look normal). Remembered per site, and applied again every time a page from it loads.
const darkSites = new Set(loadJSON("jetstream:darksites", []));
const DARK_CSS =
	"html { filter: invert(1) hue-rotate(180deg) !important; background: #fff !important; } " +
	"img, video, picture, canvas, iframe, embed, object, svg image, [style*='background-image'], #eruda { filter: invert(1) hue-rotate(180deg) !important; }";
function siteOf(tab) {
	if (!tab?.url || tab.internal) return null;
	try {
		return new URL(pageAddress(tab)).hostname;
	} catch {
		return null;
	}
}
function applyDark(tab) {
	let d;
	try {
		d = tab.iframe.contentDocument;
	} catch {
		return;
	}
	if (!d?.documentElement) return;
	const on = darkSites.has(siteOf(tab));
	let style = d.getElementById("jetstream-dark");
	if (on && !style) {
		style = d.createElement("style");
		style.id = "jetstream-dark";
		style.textContent = DARK_CSS;
		(d.head || d.documentElement).appendChild(style);
	} else if (!on && style) style.remove();
}
function toggleDark(tab) {
	const host = siteOf(tab);
	if (!host) return;
	if (darkSites.has(host)) darkSites.delete(host);
	else darkSites.add(host);
	localStorage.setItem("jetstream:darksites", JSON.stringify([...darkSites]));
	for (const t of tabs) if (siteOf(t) === host) applyDark(t);
}

// ---------- Page zoom ----------
// Remembered per site, like Force dark page. Jetstream's own pages share one zoom.
const ZOOM_STEPS = [0.3, 0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3];
const zooms = loadJSON("jetstream:zoom", {});
const zoomKey = (tab) => (tab.internal ? "jetstream" : siteOf(tab));
function zoomOf(tab) {
	const z = zooms[zoomKey(tab)];
	return ZOOM_STEPS.includes(z) ? z : 1;
}
function applyZoom(tab) {
	if (!tab.url) return;
	try {
		const d = tab.iframe.contentDocument;
		if (!d?.documentElement) return;
		const zoom = zoomOf(tab);
		let style = d.getElementById("jetstream-zoom");
		if (zoom === 1) return style?.remove();
		if (!style) {
			style = d.createElement("style");
			style.id = "jetstream-zoom";
			(d.head || d.documentElement).appendChild(style);
		}
		const css = `html { zoom: ${zoom} !important; }`;
		if (style.textContent !== css) style.textContent = css;
	} catch {}
}
// by: 1 in, -1 out, 0 back to 100%
function stepZoom(tab, by) {
	const key = tab.url && zoomKey(tab);
	if (!key) return;
	const at = ZOOM_STEPS.indexOf(zoomOf(tab));
	const zoom = by ? ZOOM_STEPS[Math.max(0, Math.min(ZOOM_STEPS.length - 1, at + by))] : 1;
	if (zoom === 1) delete zooms[key];
	else zooms[key] = zoom;
	localStorage.setItem("jetstream:zoom", JSON.stringify(zooms));
	for (const t of tabs) if (t.url && zoomKey(t) === key) applyZoom(t);
	updateBar();
	flashTip(`Zoom ${Math.round(zoom * 100)}%`);
}

// ---------- Tab sound ----------
// Every window in a tab's page that can be reached (frames loaded straight from other sites can't).
function tabWindows(tab) {
	const list = [];
	const visit = (w) => {
		try {
			if (!w.document) return;
			list.push(w);
			for (let i = 0; i < w.frames.length; i++) visit(w.frames[i]);
		} catch {}
	};
	if (tab.url) visit(tab.iframe.contentWindow);
	return list;
}
// lib/sound.js does the work in each page. Scramjet adds it to proxied pages; the rest get it here.
function syncSound(tab) {
	let audible = false;
	for (const w of tabWindows(tab)) {
		try {
			if (!w.__jetSound) {
				const d = w.document;
				if (d.readyState === "loading" || !d.documentElement || d.getElementById("jetstream-sound")) continue;
				const s = d.createElement("script");
				s.id = "jetstream-sound";
				s.src = new URL(BASE + "lib/sound.js", location.href).href + (tab.muted ? "?muted" : "");
				(d.head || d.documentElement).appendChild(s);
				continue;
			}
			w.__jetSound.sync(!!tab.muted);
			audible ||= !tab.muted && w.__jetSound.audible();
		} catch {}
	}
	if (!!tab.audible === audible) return;
	tab.audible = audible;
	renderTabs();
}
function muteTab(tab) {
	tab.muted = !tab.muted;
	if (tab.muted) tab.iframe.dataset.jetMuted = "1";
	else delete tab.iframe.dataset.jetMuted;
	syncSound(tab);
	renderTabs();
	if (tab === activeTab) flashTip(tab.muted ? "Tab muted" : "Tab unmuted");
}

// ---------- Pop-out video ----------
// The page's main video in a small window that stays on top (picture-in-picture).
function mainVideo(tab) {
	const videos = tabWindows(tab).flatMap((w) => [...w.document.querySelectorAll("video")])
		.filter((v) => v.readyState > 0 && v.videoWidth && !v.disablePictureInPicture && v.requestPictureInPicture);
	const size = (v) => v.clientWidth * v.clientHeight * (v.paused ? 1 : 10);
	return videos.sort((a, b) => size(b) - size(a))[0];
}
async function popOutVideo(tab) {
	for (const w of tabWindows(tab)) if (w.document.pictureInPictureElement) return w.document.exitPictureInPicture();
	const video = mainVideo(tab);
	if (!video) return flashTip("No video on this page that can be popped out.");
	try {
		await video.requestPictureInPicture();
	} catch {
		flashTip("This video can't be popped out.");
	}
}

// ---------- What goes in the menu ----------

function translateItem(tab, doc) {
	if (!tab.url || tab.internal || tab.direct) return null;
	const target = currentLanguage().lang;
	const pageLang = (doc?.documentElement?.lang || "").split("-")[0].toLowerCase();
	if (pageLang === target) return null; // already in your language
	let name = target;
	try {
		name = new Intl.DisplayNames([navigator.language], { type: "language" }).of(target);
	} catch {}
	const url = pageAddress(tab);
	return {
		label: `Translate to ${name}`, icon: "translate",
		run: () => navigate(tab, `https://translate.google.com/translate?sl=auto&tl=${encodeURIComponent(target)}&u=${encodeURIComponent(url)}`),
	};
}

function pageItems(tab, doc, target) {
	const w = tab.url ? tab.iframe.contentWindow : null;
	let canBack = !!tab.url, canFwd = !!tab.url;
	try {
		const nav = w?.navigation;
		if (nav && "canGoBack" in nav) {
			canBack = nav.canGoBack;
			canFwd = nav.canGoForward;
		}
	} catch {}
	const url = pageAddress(tab);
	return [
		{ label: "Back", kbd: "Alt+Left Arrow", disabled: !canBack, run: () => tabHistory(tab)?.back() },
		{ label: "Forward", kbd: "Alt+Right Arrow", disabled: !canFwd, run: () => tabHistory(tab)?.forward() },
		{ label: "Reload", kbd: "Alt+R", disabled: !tab.url, run: () => (tab.url ? reloadActive() : location.reload()) },
		"-",
		{ label: "Save as…", icon: "save", disabled: !tab.url, run: async () => download(new Blob([await pageSource(tab)], { type: "text/html" }), fileName(tab.title, ".html")) },
		{ label: "Print…", icon: "print", disabled: !tab.url, run: () => w.print() },
		"-",
		{ label: "Copy page address", icon: "link", disabled: !url, run: () => copyText(url) },
		{ label: "Open in new tab", icon: "dup", disabled: !url || tab.internal === "source", run: () => newTab(url) },
		translateItem(tab, doc),
		{ label: "Force dark page", icon: "moon", checked: darkSites.has(siteOf(tab)), disabled: !siteOf(tab), run: () => toggleDark(tab) },
		mainVideo(tab) && { label: "Pop out video", icon: "popout", kbd: "Alt+V", run: () => popOutVideo(tab) },
		"-",
		...(tab.url ? [
			{ label: "Zoom in", icon: "zoom", kbd: "Alt+Plus", run: () => stepZoom(tab, 1) },
			{ label: "Zoom out", kbd: "Alt+Minus", run: () => stepZoom(tab, -1) },
			zoomOf(tab) !== 1 && { label: `Reset zoom (${Math.round(zoomOf(tab) * 100)}%)`, kbd: "Alt+0", run: () => stepZoom(tab, 0) },
		] : []),
		"-",
		{ label: "View page source", icon: "code", disabled: !tab.url || tab.internal === "source", run: () => viewSource(tab) },
		tabWindow(tab).__jetDevOpen
			? { label: "Close devtools", icon: "inspect", kbd: "Alt+Shift+I", run: () => closeDevtools(tabWindow(tab)) }
			: { label: "Inspect", icon: "inspect", kbd: "Alt+Shift+I", run: () => inspect(tab, target) },
	];
}

function menuFor(tab, e, doc) {
	const t = e.target;
	const items = [];
	const a = t.closest?.("a[href]");
	const img = t.closest?.("img");
	const sel = String(doc.getSelection?.() || "").trim();
	const proxied = tab.url && !tab.internal && !tab.direct;
	if (a) {
		const href = proxied ? unproxy(a.href) : a.href;
		if (/^https?:/i.test(href)) {
			items.push(
				{ label: "Open link in new tab", icon: "tab", run: () => newTab(href, { background: true, opener: tab }) },
				{ label: "Open link in split view", icon: "split", run: () => splitWith(newTab(href, { background: true, opener: tab })) },
				{ label: "Copy link address", icon: "link", run: () => copyText(href) },
				"-",
			);
		}
	}
	if (img && (img.currentSrc || img.src)) {
		const raw = img.currentSrc || img.src;
		const src = proxied ? unproxy(raw) : raw;
		items.push(
			{ label: "Open image in new tab", icon: "image", disabled: !/^https?:/i.test(src), run: () => newTab(src, { background: true }) },
			{ label: "Save image as…", icon: "save", run: async () => download(await fetchImage(tab, raw), nameFromUrl(src, "image")) },
			{ label: "Copy image", icon: "copy", run: () => copyImage(tab, raw) },
			{ label: "Copy image address", icon: "link", run: () => copyText(src) },
			"-",
		);
	}
	if (sel) {
		items.push(
			{ label: "Copy", icon: "copy", kbd: "Ctrl+C", run: () => copyText(sel) },
			{ label: `Search for “${clip(sel.replace(/\s+/g, " "), 28)}”`, icon: "search", run: () => newTab(sel) },
			"-",
		);
	}
	if (a || img || sel) {
		// Like Chrome: a short menu for the thing you clicked, then Inspect.
		items.push(tabWindow(tab).__jetDevOpen
			? { label: "Close devtools", icon: "inspect", kbd: "Alt+Shift+I", run: () => closeDevtools(tabWindow(tab)) }
			: { label: "Inspect", icon: "inspect", kbd: "Alt+Shift+I", run: () => inspect(tab, t) });
		return items;
	}
	return pageItems(tab, doc, t);
}

function islandMenu(id) {
	const i = islands.get(id);
	return [
		{ label: "New tab in this island", icon: "tab", run: () => newTab(null, { near: inIsland(id).pop() }) },
		{ label: i.collapsed ? "Open island" : "Fold island", icon: "island", run: () => foldIsland(id) },
		{ label: "Name and colour…", run: () => editIsland(id) },
		"-",
		{ label: "Ungroup tabs", run: () => ungroup(id) },
		{ label: "Close island", icon: "close", run: () => inIsland(id).forEach(closeTab) },
	];
}

const stripItems = () => [
	{ label: "New tab", icon: "tab", kbd: "Alt+T", run: () => newTab() },
	{ label: "Reopen closed tab", kbd: "Alt+Shift+T", disabled: !closedTabs.length, run: reopenClosed },
];

function tabStripMenu(tab) {
	return [
		...stripItems(),
		"-",
		{ label: "Reload", disabled: !tab.url, run: () => { selectTab(tab); reloadActive(); } },
		{ label: "Duplicate", icon: "dup", disabled: !tab.url || tab.internal === "source", run: () => duplicateTab(tab) },
		splitPair?.includes(tab)
			? { label: "Close split view", icon: "split", kbd: "Alt+S", run: unsplit }
			: { label: tab === activeTab ? "Split view" : "Open in split view", icon: "split", kbd: tab === activeTab ? "Alt+S" : "", run: () => splitWith(tab) },
		{ label: "Copy page address", icon: "link", disabled: !pageAddress(tab), run: () => copyText(pageAddress(tab)) },
		{ label: tab.muted ? "Unmute tab" : "Mute tab", icon: tab.muted ? "sound" : "muted", kbd: tab === activeTab ? "Alt+M" : "", disabled: !tab.url, run: () => muteTab(tab) },
		"-",
		{ label: tab.pinned ? "Unpin tab" : "Pin tab", icon: "pin", kbd: tab === activeTab ? "Alt+Shift+P" : "", disabled: !tab.pinned && !tab.url, run: () => pinTab(tab) },
		...(tab.pinned ? [] : [
			{ label: "Move to a new island", icon: "island", run: () => editIsland(groupTabs([tab]).id) },
			...[...islands.values()].filter((i) => i.id !== tab.island).slice(0, 6).map((i) => ({ label: `Move to ${i.name ? `“${clip(i.name, 22)}”` : islandLabel(i).toLowerCase()}`, color: i.color, run: () => groupTabs([tab], i.id) })),
			tab.island && { label: "Take out of island", run: () => leaveIsland(tab) },
		]),
		"-",
		{ label: "Close tab", icon: "close", kbd: "Alt+W", run: () => closeTab(tab) },
		{ label: "Close other tabs", disabled: !tabs.some((t) => t !== tab && !t.pinned), run: () => tabs.filter((t) => t !== tab && !t.pinned).forEach(closeTab) },
	];
}

function wantsOwnMenu(e) {
	return e.shiftKey || e.defaultPrevented || isEditable(e.target);
}

// Jetstream's own window: the tab strip, and the home page.
window.addEventListener("contextmenu", (e) => {
	if (ctxEl.contains(e.target)) return e.preventDefault();
	if (wantsOwnMenu(e)) return;
	const handle = e.target.closest?.(".island-h");
	if (handle) {
		e.preventDefault();
		return showContextMenu(islandMenu(handle.dataset.island), e.clientX, e.clientY);
	}
	const tabEl = e.target.closest?.(".tab");
	if (tabEl) {
		e.preventDefault();
		return showContextMenu(tabStripMenu(tabFromEl(tabEl)), e.clientX, e.clientY);
	}
	if (e.target.closest?.("#tabstrip")) {
		e.preventDefault();
		return showContextMenu(stripItems(), e.clientX, e.clientY);
	}
	if (e.target.closest?.("dialog, #toolbar")) return; // the toolbar keeps the browser's menu
	e.preventDefault();
	// Outside the page (the home screen, or around it): a menu for Jetstream itself.
	showContextMenu(menuFor({ ...activeTab, url: null, internal: null }, e, document), e.clientX, e.clientY);
});

// Inside each tab's page. Listening on the window (bubble phase) lets the page go first: if it
// shows its own menu it cancels the event, and ours stays out of the way.
function hookFrameMenu(tab) {
	let w;
	try {
		w = tab.iframe.contentWindow;
		if (!w || w.__jetMenu) return;
		w.__jetMenu = true;
	} catch {
		return;
	}
	w.addEventListener("pointerdown", hideContextMenu, true);
	w.addEventListener("pointerdown", () => {
		if (activeTab !== tab && shownPair()?.includes(tab)) selectTab(tab);
	}, true);
	w.addEventListener("keydown", (e) => {
		if (e.key === "Escape") hideContextMenu();
	}, true);
	w.addEventListener("scroll", hideContextMenu, true);
	w.addEventListener("contextmenu", (e) => {
		if (wantsOwnMenu(e)) return;
		e.preventDefault();
		const r = tab.iframe.getBoundingClientRect();
		showContextMenu(menuFor(tab, e, w.document), r.left + e.clientX, r.top + e.clientY);
	});
}

// "Ask before leaving": a "Leave site?" prompt when the tab is closed or navigated away. Inside the
// about:blank cloak the prompt has to come from the about:blank tab itself.
function confirmLeaving(e) {
	if (leaving || !settings.confirmLeave) return;
	if (!tabs.some((t) => t.url && !t.internal)) return;
	e.preventDefault();
	e.returnValue = "";
}
window.addEventListener("beforeunload", confirmLeaving);
cloakHost()?.addEventListener("beforeunload", confirmLeaving);

// ---------- Start page: background, clock, shortcuts ----------

const DEFAULT_BG = BASE + "rain/background.webp";
let uploadedBgUrl = null;

// The picture used for the "rain" and "image" backgrounds.
async function backgroundImageUrl() {
	if (settings.bgImage === "upload") {
		if (!uploadedBgUrl) {
			const blob = await JetDB.get("background").catch(() => null);
			if (!blob) return DEFAULT_BG;
			uploadedBgUrl = URL.createObjectURL(blob);
		}
		return uploadedBgUrl;
	}
	if (/^builtin:\w+$/.test(settings.bgImage)) return builtinBgUrl(settings.bgImage);
	if (settings.bgImage) return proxiedUrl(settings.bgImage) || settings.bgImage;
	return DEFAULT_BG;
}

// Saves an uploaded or pasted picture and shows it, switching to a background that has a picture
// if the one in use doesn't.
async function setBackgroundFile(file) {
	if (!file.type.startsWith("image/")) throw new Error("That isn't a picture.");
	if (file.size > 25 * 1024 * 1024) throw new Error("That picture is too big (25 MB at most).");
	await JetDB.set("background", file);
	if (uploadedBgUrl) URL.revokeObjectURL(uploadedBgUrl);
	uploadedBgUrl = null;
	appliedBgKey = null;
	const patch = { bgImage: "upload" };
	if (!usesPicture(settings)) Object.assign(patch, settings.background === "snow" ? { snowBackdrop: "picture" } : { background: "image" });
	return updateSettings(patch);
}
// Pasting a picture on the start page makes it the background.
document.addEventListener("paste", async (e) => {
	if (els.home.hidden || e.target.closest?.("dialog")) return;
	const file = JetPaste.fromEvent(e);
	if (!file) return;
	e.preventDefault();
	try {
		await setBackgroundFile(file);
		if (!$("customize").hidden) fillCustomize();
		flashTip("Background set to the picture you pasted.");
	} catch (err) {
		flashTip(err.message || "Couldn't save that picture.");
	}
});

const FX_MODES = ["matrix", "stars", "aurora", "constellation", "waves", "fireflies", "blobs", "synthwave", "fireworks"];
const usesPicture = (s) =>
	s.background === "rain" || s.background === "image" || s.background === "snowglass" || s.background === "wind" || s.background === "tunnel" ||
	(s.background === "snow" && s.snowBackdrop !== "color") || (s.background === "parallax" && s.parallaxScene === "picture");

// ---------- Lively Wallpaper backgrounds: Parallax, Fluid, Snowy window, Clouds, Windy fog, Tunnel and Jellyfish ----------
function loadVendorScript(src, global) {
	return new Promise((resolve, reject) => {
		if (window[global]) return resolve(window[global]);
		const sc = document.createElement("script");
		sc.src = BASE + src;
		sc.onload = () => (window[global] ? resolve(window[global]) : reject(new Error(src + " didn't load")));
		sc.onerror = () => reject(new Error(src + " didn't load"));
		document.head.appendChild(sc);
	});
}
const hexRgb = (c) => {
	const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(c || "");
	return m ? [1, 2, 3].map((i) => parseInt(m[i], 16) / 255) : [1, 1, 1];
};
function applyParallax(s, want, imgUrl) {
	els.parallax.classList.toggle("off", !want);
	if (s.background !== "parallax") return ParallaxBackground.pause();
	ParallaxBackground.init(els.parallax, BASE);
	ParallaxBackground.set({
		scene: s.parallaxScene, amount: s.parallaxAmount, invert: !!s.parallaxInvert,
		color: s.fxUseAccent ? s.accent || DEFAULTS.accent : s.fxColor, image: imgUrl,
	});
	if (want) ParallaxBackground.play();
	else ParallaxBackground.pause();
}
let fluid = null, fluidLoading = null;
function fluidOptions(s) {
	return { auto: s.fluidAuto / 100 };
}
async function applyFluid(s, want) {
	els.fluid.classList.toggle("off", !want);
	if (!want) return fluid?.pause();
	try {
		fluidLoading ||= loadVendorScript("vendor/fluid/fluid.js", "FluidBackground").then((F) => F.start(els.fluid, BASE, fluidOptions(settings)));
		fluid = await fluidLoading;
	} catch (e) {
		els.fluid.classList.add("off");
		return console.warn("Fluid background disabled:", e);
	}
	if (settings.background !== "fluid" || els.home.hidden) return fluid.pause(); // changed while it loaded
	fluid.set(fluidOptions(s));
	const c = fluid.config;
	c.SPLAT_RADIUS = 0.05 + (s.fluidSize / 100) * 0.6;
	c.DENSITY_DISSIPATION = 0.2 + (s.fluidFade / 100) * 3;
	const lite = isLite();
	const bloom = !!s.fluidBloom && !lite;
	if (c.BLOOM !== bloom || c.SUNRAYS !== bloom) {
		c.BLOOM = c.SUNRAYS = bloom;
		fluid.updateKeywords();
	}
	if (matchMedia("(prefers-reduced-motion: reduce)").matches) fluid.pause();
	else fluid.play();
}
let snowGlassReady = null;
function applySnowGlass(s, want, imgUrl) {
	els.snowglass.classList.toggle("off", !want);
	if (!want) return SnowWindow.pause();
	SnowWindow.set({
		layers: Math.round((s.swAmount / 100) * 200), speed: 0.1 + (s.swSpeed / 100) * 2.5, blur: (s.swBlur / 100) * 1,
		color: hexRgb(s.snowColor), parallax: s.swParallax ? 1 : 0,
	});
	if (!snowGlassReady) {
		snowGlassReady = SnowWindow.init(els.snowglass, BASE, { image: imgUrl, lowPower: isLite() }).then(() => (snowGlassReady.image = imgUrl));
		snowGlassReady.catch((e) => {
			els.snowglass.classList.add("off");
			console.warn("Snowy window disabled:", e);
		});
	}
	snowGlassReady.then(() => {
		if (imgUrl && snowGlassReady.image !== imgUrl) {
			snowGlassReady.image = imgUrl;
			SnowWindow.setImage(imgUrl).catch(() => {});
		}
		if (settings.background === "snowglass" && !els.home.hidden) SnowWindow.play();
		else SnowWindow.pause();
	}).catch(() => {});
}

// ---------- Snow background: hcodes/snowflakes (MIT), loaded the first time it's needed ----------
let snowLib = null, snow = null;
function loadSnow() {
	snowLib ||= new Promise((resolve, reject) => {
		const sc = document.createElement("script");
		sc.src = BASE + "vendor/snowflakes/snowflakes.min.js";
		sc.onload = () => (window.Snowflakes ? resolve(window.Snowflakes) : reject(new Error("Snowflakes didn't load")));
		sc.onerror = () => reject(new Error("Snowflakes didn't load"));
		document.head.appendChild(sc);
	});
	return snowLib;
}
function snowParams(s) {
	const max = Math.round(14 + (s.snowSize / 100) * 46); // biggest flake: 14 to 60 px
	return {
		color: s.snowColor || "#ffffff",
		count: Math.max(5, Math.round((10 + (s.snowAmount / 100) * 290) * (isLite() ? 0.5 : 1))),
		speed: 0.3 + (s.snowSpeed / 100) * 2.7,
		minSize: Math.max(6, Math.round(max * 0.35)),
		maxSize: max,
		wind: !!s.snowWind,
		rotation: !!s.snowRotation,
		minOpacity: 0.55,
		maxOpacity: 1,
		zIndex: 0,
	};
}
async function applySnow(s, want) {
	els.snow.classList.toggle("off", !want);
	if (!want) {
		snow?.stop();
		return;
	}
	let Snowflakes;
	try {
		Snowflakes = await loadSnow();
	} catch (e) {
		return console.warn("Snow background disabled:", e);
	}
	if (settings.background !== "snow" || els.home.hidden) return; // changed while it loaded
	const params = snowParams(s);
	if (!snow) snow = new Snowflakes({ ...params, container: els.snow });
	else snow.setParams(params);
	// "Reduce motion": the flakes stay where they are.
	if (matchMedia("(prefers-reduced-motion: reduce)").matches) snow.stop();
	else snow.start();
}
const LIVELY_SHADERS = ["clouds", "wind", "tunnel"];
function applyLively(s, want, imgUrl) {
	els.lively.classList.toggle("off", !want);
	if (!want) return LivelyShaders.pause();
	LivelyShaders.init(els.lively, BASE);
	LivelyShaders.setLowPower(isLite());
	LivelyShaders.show(s.background, {
		speed: 0.1 + (s.lvSpeed / 100) * 1.8, follow: s.lvFollow ? 1 : 0, still: matchMedia("(prefers-reduced-motion: reduce)").matches,
		mood: s.cloudMood, scale: 0.95 - (s.cloudSize / 100) * 0.68,
		amount: 0.2 + (s.fogAmount / 100) * 0.6, color: hexRgb(s.fogColor),
		square: !!s.tunnelSquare, image: imgUrl,
	}).catch((e) => {
		els.lively.classList.add("off"); // the picture or colour under it stays
		console.warn("Background disabled:", e);
	});
}
// Medusae runs in its own frame, because it brings an old version of three.js.
let jellyReady = null;
async function applyJellyfish(s, want) {
	els.jellyfish.classList.toggle("off", !want);
	if (!want) return els.jellyfish.contentWindow?.Jellyfish?.pause();
	jellyReady ||= new Promise((resolve) => {
		els.jellyfish.onload = () => resolve(els.jellyfish.contentWindow.Jellyfish);
		els.jellyfish.src = BASE + "vendor/medusae/index.html";
	});
	const jelly = await jellyReady;
	if (!jelly) return els.jellyfish.classList.add("off"); // no WebGL
	if (settings.background !== "jellyfish" || els.home.hidden) return jelly.pause(); // changed while it loaded
	jelly.set({ size: settings.jellySize / 100, turn: !!settings.jellyTurn, side: !!settings.jellySide, low: isLite(), still: matchMedia("(prefers-reduced-motion: reduce)").matches });
	jelly.play();
}
const jellyOn = () => (settings.background === "jellyfish" && !els.home.hidden ? els.jellyfish.contentWindow?.Jellyfish : null);
addEventListener("pointermove", (e) => jellyOn()?.move(settings.lvFollow ? (e.clientX / innerWidth) * 2 - 1 : 0), { passive: true });
els.home.addEventListener("click", (e) => {
	if (!e.target.closest("button, a, input, form")) jellyOn()?.nudge((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
});
function fxOptions(s) {
	if (s.background === "matrix") {
		return {
			color: s.matrixColor, rainbow: !!s.matrixRainbow, speed: s.matrixSpeed, size: s.matrixSize, density: s.matrixDensity,
			trail: s.matrixTrail, chars: s.matrixChars, custom: s.matrixCustom, glow: !!s.matrixGlow,
		};
	}
	return {
		color: s.fxUseAccent ? s.accent || DEFAULTS.accent : s.fxColor, speed: s.fxSpeed, amount: s.fxAmount,
		bg1: s.bgColor1, bg2: s.bgColor2,
	};
}

let rainReady = null;
let appliedBgKey = null;
let bgGeneration = 0;
async function applyBackground(s = settings) {
	const gen = ++bgGeneration;
	const onHome = !els.home.hidden;
	const mode = s.background;
	document.documentElement.dataset.bg = mode;
	document.documentElement.dataset.picture = mode === "image" && s.bgImage.startsWith("builtin:") ? builtinName(s.bgImage) : ""; // framed in themes.css
	if (usesPicture(s)) preloadPictures(s.bgImage);
	els.bgDim.style.opacity = s.bgDim / 100;

	RainBackground.set({
		intensity: s.rainAmount / 100,
		speed: s.rainSpeed / 100,
		zoom: 4.2 - (s.rainSize / 100) * 3.2, // bigger "size" = larger drops = less zoom
		blur: (s.rainBlur / 100) * 1.2,
		lightning: s.lightning,
		uncapped: !!s.rainUncapped,
	});

	// Static layer behind everything (also shown while the rain loads, or without WebGL).
	const imgUrl = usesPicture(s) ? await backgroundImageUrl() : null;
	if (gen !== bgGeneration) return; // a newer change arrived while the picture was loading
	const key = mode + "|" + imgUrl + "|" + s.bgColor1 + "|" + s.bgColor2 + "|" + (s.bgGradient !== false);
	if (key !== appliedBgKey) {
		appliedBgKey = key;
		if (imgUrl) els.bg.style.background = `#1b2430 url("${imgUrl}") center / cover no-repeat`;
		else if (mode === "color") els.bg.style.background = s.bgGradient === false ? s.bgColor1 : `linear-gradient(160deg, ${s.bgColor1}, ${s.bgColor2})`;
		else if (mode === "snow") els.bg.style.background = `linear-gradient(180deg, ${s.bgColor1}, ${s.bgColor2})`;
		else if (FX_MODES.includes(mode) || mode === "fluid" || mode === "parallax" || mode === "clouds" || mode === "jellyfish") els.bg.style.background = "#000";
		else els.bg.style.background = "var(--bg)";
		if (mode === "rain" && RainBackground.ready) RainBackground.setImage(imgUrl).catch(() => {});
	}

	// Animated effects (lib/fx.js). Snow is separate, below.
	const wantFx = FX_MODES.includes(mode) && onHome;
	els.fx.classList.toggle("off", !wantFx);
	if (FX_MODES.includes(mode)) {
		FxBackground.init(els.fx);
		FxBackground.set(mode, fxOptions(s));
	}
	if (wantFx) FxBackground.play();
	else FxBackground.pause();
	applySnow(s, mode === "snow" && onHome);
	applyParallax(s, mode === "parallax" && onHome, imgUrl);
	applyFluid(s, mode === "fluid" && onHome);
	applySnowGlass(s, mode === "snowglass" && onHome, imgUrl);
	applyLively(s, LIVELY_SHADERS.includes(mode) && onHome, imgUrl);
	applyJellyfish(s, mode === "jellyfish" && onHome);

	const wantRain = mode === "rain" && onHome;
	els.rain.classList.toggle("off", !wantRain);
	if (!wantRain) return RainBackground.pause();
	if (!rainReady) {
		rainReady = RainBackground.init(els.rain, BASE, { lowPower: isLite(), image: imgUrl }).catch((e) => {
			console.warn("Rain background disabled:", e); // the still picture stays in place
			throw e;
		});
	}
	rainReady.then(() => (settings.background === "rain" && !els.home.hidden ? RainBackground.play() : RainBackground.pause())).catch(() => {});
}

const BG_CREDITS = {
	rain: ["Rain by rocksdanister", "https://github.com/rocksdanister/rain"],
	snowglass: ["Snowy window by rocksdanister", "https://github.com/rocksdanister/snow"],
	fluid: ["Fluid by Pavel Dobryakov", "https://github.com/PavelDoGreat/WebGL-Fluid-Simulation"],
	parallax: ["Parallax.js", "https://github.com/wagerfield/parallax"],
	clouds: ["Clouds by nimitz", "https://www.shadertoy.com/view/3l23Rh"],
	wind: ["Wind of Change by FatumR", "https://www.shadertoy.com/view/ldBSDd"],
	tunnel: ["Tunnel by Inigo Quilez", "https://www.shadertoy.com/view/Ms2SWW"],
	jellyfish: ["Medusae by Ash Weeks", "https://github.com/milcktoast/particulate-medusae"],
};

// Game themes have their own greetings (lib/greetings.js). Each start page keeps the one it got
// until you open another, so it doesn't change while you read it.
const greetingDecks = {};
function nextGreeting(theme) {
	let deck = greetingDecks[theme];
	if (!deck?.length) {
		deck = greetingDecks[theme] = JetGreetings[theme].slice();
		for (let i = deck.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[deck[i], deck[j]] = [deck[j], deck[i]];
		}
	}
	return deck.pop();
}
function greetingText(h) {
	const theme = themeById(settings.theme)?.greeting ?? settings.theme;
	const tab = activeTab && !activeTab.url ? activeTab : tabs.find((t) => !t.url);
	if (tab && Object.hasOwn(JetGreetings, theme)) {
		if (tab.greeting?.theme !== theme) tab.greeting = { theme, text: nextGreeting(theme) };
		return tab.greeting.text;
	}
	return h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function tickClock() {
	const now = new Date();
	const locale = currentLanguage().tag;
	const h = now.getHours();
	$("greeting").hidden = !settings.showGreeting;
	$("clock-time").hidden = !settings.showClock;
	$("clock-date").hidden = !settings.showDate;
	$("greeting").textContent = greetingText(h);
	// The time in large type; AM/PM (or the locale's word for it) set smaller beside it.
	const parts = new Intl.DateTimeFormat(locale, {
		hour: "numeric",
		minute: "2-digit",
		second: settings.showSeconds ? "2-digit" : undefined,
		hour12: !settings.clock24,
	}).formatToParts(now);
	const period = parts.filter((p) => p.type === "dayPeriod").map((p) => p.value).join("");
	const time = parts.filter((p) => p.type !== "dayPeriod").map((p) => p.value).join("").trim();
	const clock = $("clock-time");
	if (clock.dataset.shown !== time + period) {
		clock.dataset.shown = time + period;
		clock.textContent = time;
		if (period) clock.insertAdjacentHTML("beforeend", `<small class="period"></small>`), (clock.lastChild.textContent = period);
	}
	$("clock-date").textContent = now.toLocaleDateString(locale, { weekday: "long", month: "long", day: "numeric" });
}
tickClock();
setInterval(() => document.hidden || els.home.hidden || tickClock(), 1000);

const AVATAR_COLORS = ["#4f7cff", "#e5484d", "#30a46c", "#f76b15", "#8e4ec6", "#12a594", "#d6409f", "#ffb224"];
function renderShortcuts() {
	els.scSection.hidden = !settings.showShortcuts;
	if (!els.home.hidden) renderRecent();
	els.scGrid.querySelectorAll(".sc").forEach((b) => LiquidGlass.detach(b));
	els.scGrid.innerHTML = "";
	shortcuts.forEach((sc, i) => {
		const b = document.createElement("button");
		b.className = "sc";
		b.title = sc.url;
		const ico = document.createElement("span");
		ico.className = "ico";
		ico.style.background = AVATAR_COLORS[[...sc.name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_COLORS.length];
		ico.textContent = sc.name.trim().charAt(0).toUpperCase();
		if (iconFrame) {
			const img = new Image();
			img.alt = "";
			loadIcon(img, sc.url, () => {
				ico.textContent = "";
				ico.style.background = ""; // the light icon plate (style.css)
				ico.appendChild(img);
			});
		}
		const name = document.createElement("span");
		name.className = "name";
		name.textContent = sc.name;
		const rm = document.createElement("span");
		rm.className = "remove";
		rm.title = "Remove";
		rm.innerHTML = ICONS.close;
		rm.addEventListener("click", (e) => {
			e.stopPropagation();
			shortcuts.splice(i, 1);
			saveShortcuts();
			renderShortcuts();
		});
		b.append(ico, name, rm);
		b.addEventListener("click", () => {
			if (els.scSection.classList.contains("editing")) return;
			if (settings.shortcutsNewTab) newTab(sc.url);
			else navigate(activeTab, sc.url);
		});
		b.addEventListener("auxclick", (e) => e.button === 1 && newTab(sc.url, { background: true }));
		els.scGrid.appendChild(b);
	});
	if (els.scSection.classList.contains("editing")) {
		const add = document.createElement("button");
		add.className = "sc add";
		add.innerHTML = ICONS.plus + "<span class='name'>Add</span>";
		add.addEventListener("click", () => {
			$("sc-name").value = "";
			$("sc-url").value = "";
			$("sc-dialog").showModal();
		});
		els.scGrid.appendChild(add);
	}
}

// ---------- Start page: "Jump back in" ----------
// The last few sites visited, one per site, newest first.
function renderRecent() {
	const box = $("recent");
	const seen = new Set();
	const items = [];
	for (const v of visits) {
		let host;
		try {
			host = new URL(v.url).hostname.replace(/^www\./, "");
		} catch {
			continue;
		}
		if (!host || seen.has(host) || shortcuts.some((s) => String(s.url).includes(host))) continue;
		seen.add(host);
		items.push({ ...v, host });
		if (items.length === 5) break;
	}
	box.hidden = !settings.showRecent || !items.length;
	const list = $("recent-list");
	const key = items.map((i) => i.url).join("|");
	if (list.dataset.key === key) return;
	list.dataset.key = key;
	list.innerHTML = "";
	for (const it of items) {
		const b = document.createElement("button");
		b.type = "button";
		b.className = "recent-item";
		b.title = it.url;
		const ico = document.createElement("span");
		ico.className = "ico";
		ico.textContent = it.host.charAt(0).toUpperCase();
		if (iconFrame) {
			const img = new Image();
			img.alt = "";
			loadIcon(img, it.url, () => ((ico.textContent = ""), ico.appendChild(img)));
		}
		const text = document.createElement("span");
		text.className = "text";
		const title = document.createElement("b");
		title.textContent = it.title && it.title !== it.url ? it.title : it.host;
		const host = document.createElement("small");
		host.textContent = it.host;
		text.append(title, host);
		b.append(ico, text);
		b.addEventListener("click", () => navigate(activeTab, it.url));
		b.addEventListener("auxclick", (e) => e.button === 1 && newTab(it.url, { background: true }));
		list.appendChild(b);
	}
}

// ---------- Start page: Customize panel ----------
const CZ_BACKGROUNDS = [
	["rain", "Rain"], ["image", "Picture"], ["color", "Colour"], ["matrix", "Matrix"], ["stars", "Starfield"],
	["aurora", "Aurora"], ["constellation", "Constellation"], ["snow", "Snow"], ["waves", "Waves"], ["fireflies", "Fireflies"],
	["blobs", "Lava lamp"], ["synthwave", "Synthwave"], ["fireworks", "Fireworks"], ["parallax", "Parallax"], ["fluid", "Fluid"],
	["snowglass", "Snowy window"], ["clouds", "Clouds"], ["wind", "Windy fog"], ["tunnel", "Tunnel"], ["jellyfish", "Jellyfish"], ["none", "Off"],
];
const CZ_MATRIX_COLORS = ["#39ff14", "#00e5ff", "#ff3ea5", "#ffb000", "#a78bfa", "#ff4040", "#ffffff"];
$("cz-bgs").innerHTML = CZ_BACKGROUNDS.map(([id, name]) =>
	`<button type="button" class="cz-bg pv-${id}" data-bg="${id}" aria-pressed="false"><span>${name}</span></button>`).join("");
$("cz-swatches").innerHTML = CZ_MATRIX_COLORS.map((c) => `<button type="button" style="background:${c}" data-c="${c}" aria-label="Code colour ${c}"></button>`).join("") +
	`<button type="button" class="rainbow" data-c="rainbow" aria-label="Rainbow"></button>`;

function fillCustomize() {
	for (const b of $("cz-bgs").children) {
		const on = b.dataset.bg === settings.background;
		b.classList.toggle("on", on);
		b.setAttribute("aria-pressed", on);
	}
	const pictures = themePictureButtons("cz-bg");
	$("cz-theme").hidden = !pictures;
	if ($("cz-pictures").dataset.theme !== pictures) ($("cz-pictures").dataset.theme = pictures), ($("cz-pictures").innerHTML = pictures);
	for (const b of $("cz-pictures").children) {
		const on = settings.background === "image" && b.dataset.picture === settings.bgImage;
		b.classList.toggle("on", on);
		b.setAttribute("aria-pressed", on);
	}
	$("cz-matrix").hidden = settings.background !== "matrix";
	$("cz-snow").hidden = settings.background !== "snow";
	$("cz-snow-pic").checked = settings.snowBackdrop !== "color";
	for (const b of $("cz-swatches").children) {
		b.classList.toggle("on", b.dataset.c === "rainbow" ? !!settings.matrixRainbow : !settings.matrixRainbow && b.dataset.c === settings.matrixColor);
	}
	for (const el of document.querySelectorAll("[data-cz]")) el.checked = !!settings[el.dataset.cz];
	// The picture tiles show the picture in use.
	const pics = $("cz-bgs").querySelectorAll('[data-bg="image"], [data-bg="snowglass"], [data-bg="wind"]');
	backgroundImageUrl().then((u) => pics.forEach((p) => (p.style.backgroundImage = `url("${u}")`))).catch(() => {});
	$("cz-bgs").querySelector('[data-bg="color"]').style.background = settings.bgGradient === false ? settings.bgColor1 : `linear-gradient(160deg, ${settings.bgColor1}, ${settings.bgColor2})`;
}
// The panel opens just above the Customize button, which keeps it clear of the side dock.
function placeCustomize() {
	const panel = $("customize"), btn = $("cz-open").getBoundingClientRect();
	// On narrow screens it spans the width instead.
	panel.style.right = (innerWidth < 640 ? 12 : Math.max(12, innerWidth - btn.right)) + "px";
	panel.style.bottom = Math.max(12, innerHeight - btn.top + 10) + "px";
	// It stops below the toolbar, when that is at the top.
	const bar = $("chrome").getBoundingClientRect();
	const top = bar.top < 40 && bar.bottom < innerHeight / 2 ? bar.bottom : 0;
	panel.style.maxHeight = Math.max(200, btn.top - top - 22) + "px";
}
addEventListener("resize", () => $("customize").hidden || placeCustomize());
function openCustomize() {
	fillCustomize();
	$("customize").hidden = false;
	placeCustomize();
	$("cz-open").setAttribute("aria-expanded", "true");
	$("cz-bgs").querySelector(".on, button")?.focus();
}
function closeCustomize(refocus = true) {
	if ($("customize").hidden) return;
	$("customize").hidden = true;
	$("cz-open").setAttribute("aria-expanded", "false");
	if (refocus) $("cz-open").focus();
}
$("cz-open").addEventListener("click", () => ($("customize").hidden ? openCustomize() : closeCustomize()));
$("cz-close").addEventListener("click", () => closeCustomize());
$("cz-bgs").addEventListener("click", async (e) => {
	const b = e.target.closest("[data-bg]");
	if (!b) return;
	await updateSettings({ background: b.dataset.bg });
	fillCustomize();
});
$("cz-pictures").addEventListener("click", async (e) => {
	const b = e.target.closest("button");
	if (!b) return;
	await updateSettings({ background: "image", bgImage: b.dataset.picture });
	fillCustomize();
});
$("cz-swatches").addEventListener("click", async (e) => {
	const b = e.target.closest("[data-c]");
	if (!b) return;
	await updateSettings(b.dataset.c === "rainbow" ? { matrixRainbow: true } : { matrixColor: b.dataset.c, matrixRainbow: false });
	fillCustomize();
});
for (const el of document.querySelectorAll("[data-cz]")) {
	el.addEventListener("change", () => updateSettings({ [el.dataset.cz]: el.checked }));
}
$("cz-snow-pic").addEventListener("change", (e) => updateSettings({ snowBackdrop: e.target.checked ? "picture" : "color" }));
$("cz-more").addEventListener("click", () => {
	closeCustomize(false);
	openInternal("settings");
});
$("cz-themes").addEventListener("click", () => {
	closeCustomize(false);
	openInternal("themes");
});
// Close on Escape (focus returns to the button) or a click outside the panel.
$("customize").addEventListener("keydown", (e) => e.key === "Escape" && (e.stopPropagation(), closeCustomize()));
document.addEventListener("pointerdown", (e) => {
	if (!$("customize").hidden && !e.target.closest("#customize, #cz-open")) closeCustomize(false);
});

$("sc-edit").addEventListener("click", (e) => {
	const editing = els.scSection.classList.toggle("editing");
	e.target.textContent = editing ? "Done" : "Edit shortcuts";
	renderShortcuts();
});
$("sc-dialog").addEventListener("close", () => {
	if ($("sc-dialog").returnValue !== "add") return;
	const name = $("sc-name").value.trim();
	let url = $("sc-url").value.trim();
	if (!name || !url) return;
	if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(url)) url = "https://" + url;
	shortcuts.push({ name, url });
	saveShortcuts();
	renderShortcuts();
});
$("foot-glass").addEventListener("click", toggleLiquidGlass);
function toggleLiquidGlass() {
	updateSettings({ liquidGlass: !settings.liquidGlass });
}

// ---------- Applying settings ----------

// Lite mode: lower-resolution rain and no live background blur behind panels (that blur is
// recomputed on every rain frame, which is expensive on Chromebook GPUs).
function applyLook() {
	const root = document.documentElement;
	applyDock();
	// Theme colours and layout (themes.css). The default theme needs no attribute.
	const theme = themeById(settings.theme);
	if (theme && theme.id !== "jetstream") root.dataset.theme = theme.custom ? "custom" : theme.id;
	else delete root.dataset.theme;
	applyMix(theme);
	root.dataset.tone = theme?.tone || "dark";
	root.dataset.layout = LAYOUTS.includes(settings.layout) ? settings.layout : "floating";
	root.classList.toggle("lc", settings.lowercase !== false);
	window.JetFonts?.apply(document, settings);
	themePages();
	root.classList.toggle("lite", isLite());
	root.classList.toggle("no-glass", !settings.glass);
	// Liquid glass is re-rendered with every rain frame, so it's skipped in Lite mode.
	applyGlassEngine();
	const btn = $("foot-glass");
	btn.hidden = !LiquidGlass.supported && !GL_SUPPORTED;
	btn.textContent = `Liquid glass: ${settings.liquidGlass ? (isLite() ? "on (paused in Lite mode)" : "on") : "off"}`;
	root.style.setProperty("--accent", settings.accent || DEFAULTS.accent);
	const engine = { duckduckgo: "DuckDuckGo", google: "Google", bing: "Bing", brave: "Brave" }[settings.search];
	els.homeInput.placeholder = engine ? `Search ${engine} or type a URL` : "Search the web or type a URL";
	// Credit for the backgrounds that ask for it.
	const credit = BG_CREDITS[settings.background];
	$("rain-credit").hidden = !credit;
	if (credit) [$("rain-credit").textContent, $("rain-credit").href] = credit;
	if (!$("customize").hidden) fillCustomize();
	RainBackground.setLowPower(isLite());
	FxBackground.setLowPower(isLite());
	if (SnowWindow.ready) SnowWindow.setLowPower(isLite());
	LivelyShaders.setLowPower(isLite());
}

// Tab disguise: the tab always shows a fake title and icon (forced on; see enforceCloak).
function applyCloak() {
	const docs = [document];
	// Inside the about:blank tab, that tab's own title and icon are the ones you see.
	const host = cloakHost();
	if (host) docs.push(host.document);
	for (const d of docs) {
		d.title = settings.cloakTitle;
		let l = d.querySelector('link[rel="icon"]');
		if (!l) {
			l = d.createElement("link");
			l.rel = "icon";
			d.head.appendChild(l);
		}
		if (l.href !== settings.cloakIcon) l.href = settings.cloakIcon;
	}
}

async function applySettings(prev) {
	applyLook();
	applyCloak();
	await applyBackground();
	tickClock();
	renderShortcuts();
	if (prev.search !== settings.search) preconnect(true);
	const transportChanged =
		prev.wisp !== settings.wisp || prev.transport !== settings.transport || prev.connections !== settings.connections;
	if (transportChanged && controller) {
		try {
			controller.setTransport(await makeTransport());
		} catch (e) {
			setStatus("Error: " + e.message, true);
		}
	}
}

function updateSettings(partial) {
	const prev = settings;
	settings = enforceCloak({ ...settings, ...partial });
	saveSettings();
	return applySettings(prev);
}

// ---------- Page pictures (games page) ----------
// The picture a site shows when it's shared (og:image), found by reading the page through the
// proxy. Results are remembered for a week, so each page is only read once.

const PAGE_IMAGE_KEY = "jetstream:pageimages";
const PAGE_IMAGE_TTL = 7 * 24 * 3600 * 1000;
const pageImageJobs = new Map();
let pageImageSlots = 3; // read at most a few pages at once
const pageImageQueue = [];

async function withPageImageSlot(fn) {
	if (pageImageSlots === 0) await new Promise((r) => pageImageQueue.push(r));
	pageImageSlots--;
	try {
		return await fn();
	} finally {
		pageImageSlots++;
		pageImageQueue.shift()?.();
	}
}

function findPageImage(html, base) {
	const metas = [
		/<meta[^>]+(?:property|name)=["'](?:og:image(?::secure_url)?|twitter:image(?::src)?)["'][^>]*>/gi,
		/<link[^>]+rel=["'][^"']*apple-touch-icon[^"']*["'][^>]*>/gi,
	];
	for (const re of metas) {
		for (const tag of html.match(re) || []) {
			const m = tag.match(/(?:content|href)=["']([^"']+)["']/i);
			if (!m) continue;
			try {
				return new URL(m[1].replace(/&amp;/g, "&"), base).href;
			} catch {}
		}
	}
	return null;
}

// Resolves to the real (unproxied) picture URL, or null.
function pageImage(url) {
	const memory = loadJSON(PAGE_IMAGE_KEY, {});
	const hit = memory[url];
	if (hit && Date.now() - hit.t < PAGE_IMAGE_TTL) return Promise.resolve(hit.img);
	if (!pageImageJobs.has(url)) {
		pageImageJobs.set(url, withPageImageSlot(async () => {
			await ensureBooted();
			let page = url;
			let res;
			for (let hops = 0; hops < 5; hops++) {
				res = await controller.transport.request(new URL(page), "GET", null, [
					["User-Agent", navigator.userAgent],
					["Accept", "text/html"],
					["Accept-Language", currentLanguage().acceptLanguage],
				], undefined);
				const location = res.status >= 300 && res.status < 400 && (res.headers || []).find(([k]) => k.toLowerCase() === "location");
				if (!location) break;
				new Response(res.body).body?.cancel().catch(() => {});
				page = new URL(location[1], page).href; // follow redirects
			}
			// Only the start of the page is needed (the <head>).
			const reader = new Response(res.body).body.getReader();
			const decoder = new TextDecoder();
			let html = "";
			while (html.length < 400000) {
				const { done, value } = await reader.read();
				if (done) break;
				html += decoder.decode(value, { stream: true });
				if (/<\/head>/i.test(html)) break;
			}
			reader.cancel().catch(() => {});
			return findPageImage(html, page);
		}).then((img) => {
			const all = loadJSON(PAGE_IMAGE_KEY, {});
			all[url] = { img, t: Date.now() };
			localStorage.setItem(PAGE_IMAGE_KEY, JSON.stringify(all));
			return img;
		}).catch(() => null).finally(() => pageImageJobs.delete(url)));
	}
	return pageImageJobs.get(url);
}

// ---------- API for the built-in pages (settings, history, games) ----------

window.Jetstream = {
	VERSION, DEFAULTS, LANGUAGES, WISP_SERVERS, VPN_SERVERS, LOW_END_DEVICE, THEMES, LAYOUTS,
	get customThemes() { return customThemes.map((d) => structuredClone(d)); },
	themeById, mixedTheme, cleanTheme, saveTheme, deleteTheme, compileTheme, loadThemeSheets, mixFonts, currentBackground, fxOptions, FX_MODES,
	mixCss: () => mixCss.pages,
	applyTheme, themePictures, themePictureButtons, BG_GALLERY, galleryUrl, builtinBgUrl, usesPicture, backgroundImageUrl, SMARTTUBE_URL, DEFAULT_YT: DEFAULTS.ytFrontend,
	get settings() { return { ...settings }; },
	update: updateSettings,
	reset() {
		localStorage.removeItem("jetstream:settings");
		settings = enforceCloak({ ...DEFAULTS });
		return applySettings({});
	},
	get shortcuts() { return shortcuts.map((s) => ({ ...s })); },
	setShortcuts(list) {
		shortcuts = list.map(({ name, url }) => ({ name: String(name), url: String(url) }));
		saveShortcuts();
		renderShortcuts();
	},
	defaultShortcuts: () => DEFAULT_SHORTCUTS.map((s) => ({ ...s })),
	sourceFor: (id) => sourceStore.get(+id) || null,
	get history() { return visits.slice(); },
	deleteHistory(times) {
		const drop = new Set(times);
		visits = visits.filter((h) => !drop.has(h.time));
		saveHistory();
	},
	clearHistory() {
		visits = [];
		closedTabs.length = 0;
		saveHistory();
	},
	// Used by 404.html when a proxied page ends up outside the proxy.
	unproxy,
	reopenFrame(win, url) {
		const tab = tabs.find((t) => t.iframe.contentWindow === win);
		if (!tab || tab.reopened === url) return false; // don't loop if it fails twice
		tab.reopened = url;
		navigate(tab, url);
		return true;
	},
	open(url, { newTab: inNew = false } = {}) {
		if (inNew) newTab(url);
		else navigate(activeTab, url);
	},
	setBackgroundFile,
	async clearBackgroundFile() {
		await JetDB.del("background").catch(() => {});
		uploadedBgUrl = null;
		appliedBgKey = null;
		return updateSettings({ bgImage: "" });
	},
	cacheInfo: () => JetCache.info(),
	clearCache: () => JetCache.clear(),
	async clearCookies() {
		await ensureBooted().catch(() => {});
		if (!controller) return;
		controller.cookieJar.clear();
		await controller.persistCookies();
	},
	async testServers() {
		const list = [...new Set([settings.wisp, ...WISP_SERVERS].filter(Boolean))];
		return Promise.all(list.map((url) => probeWisp(url, 5000).catch(() => ({ url, ms: null }))));
	},
	status: () => ({
		wisp: wispInUse,
		transport: settings.transport,
		lite: isLite(),
		blocked: counters.blocked,
		cached: counters.cached,
		blocklistSize: JetBlocklist.count,
		scramjet: $scramjet.versionInfo?.version,
	}),
	pageImage,
	async proxied(url) {
		await ensureBooted();
		return proxiedUrl(url);
	},
	// Loads a site's icon into an <img> (tries several sources).
	async loadIcon(img, url, onLoad) {
		await ensureBooted();
		loadIcon(img, url, onLoad);
	},
	panic,
	openCloaked,
	comboOf,
	exportData: () => ({ app: "jetstream", version: VERSION, settings, shortcuts, themes: customThemes }),
	importData(data) {
		if (!data || data.app !== "jetstream") throw new Error("This isn't a [jetstream] settings file.");
		if (Array.isArray(data.shortcuts)) Jetstream.setShortcuts(data.shortcuts);
		// Your own themes are added to the ones here (the same one is replaced).
		if (Array.isArray(data.themes)) {
			const added = data.themes.map(cleanTheme).filter((d) => d?.id);
			customThemes = customThemes.filter((d) => !added.some((a) => a.id === d.id)).concat(added);
			storeThemes();
		}
		return updateSettings({ ...DEFAULTS, ...data.settings });
	},
};

// ---------- Start ----------

// iOS-style liquid glass on the start page's search box and shortcut tiles (tiles are added in renderShortcuts).
LiquidGlass.attach(els.homeForm, { bezel: 24, thickness: 64, tint: "rgba(8, 12, 20, 0.22)" });
// The toolbar and its address bar.
LiquidGlass.attach($("chrome"), { bezel: 10, thickness: 34, blur: 3, saturation: 1.4, specular: 0.18, tint: "rgba(12, 16, 24, 0.55)" });
LiquidGlass.attach(els.barForm, { bezel: 12, thickness: 30, blur: 1, specular: 0.3, tint: "rgba(0, 0, 0, 0.32)" });
// The loading card and the pop-up note are glass too. Dark tints keep their
// text readable on bright backgrounds.
LiquidGlass.attach(document.querySelector(".loader-card"), { bezel: 20, refract: false, specular: 0.6, tint: "rgba(255, 255, 255, 0.05)" });
LiquidGlass.attach($("cloak-note"), { bezel: 16, thickness: 44, tint: "rgba(8, 12, 20, 0.42)" });
applyLook();
applyCloak();
renderShortcuts();

// Deep links: https://you.github.io/repo/#https://example.com
const initial = location.hash.length > 1 ? decodeURIComponent(location.hash.slice(1)) : null;
// Pinned tabs always come back; the others when "Reopen tabs" is on. (Older versions saved plain addresses.)
const savedTabs = [loadJSON("jetstream:tabs", [])].flat().map((t) => (typeof t === "string" ? { url: t } : t)).filter((t) => t && typeof t.url === "string" && t.url);
const restore = settings.restoreTabs && !initial ? savedTabs.filter((t) => !t.pinned) : [];
const firstTab = newTab(initial || restore[0]?.url);
const reopened = [[firstTab, restore[0]], ...restore.slice(1).map((t) => [newTab(t.url, { background: true }), t])];
for (const t of savedTabs.filter((t) => t.pinned)) newTab(t.url, { background: true, pinned: true });
// Islands are put back once all their tabs are open (a lone tab would leave an automatic one).
for (const [tab, saved] of reopened) {
	const i = saved?.island;
	if (!i?.id) continue;
	const id = String(i.id);
	if (!islands.has(id)) createIsland({ id, name: String(i.name || "").slice(0, 24), color: ISLAND_COLORS.includes(i.color) ? i.color : ISLAND_COLORS[0], collapsed: !!i.collapsed, auto: !!i.auto });
	tab.island = id;
}
tabsChanged();
window.addEventListener("hashchange", () => {
	if (location.hash.length > 1) newTab(decodeURIComponent(location.hash.slice(1)));
});

// Optionally reopen inside an about:blank tab right away (needs pop-ups allowed for this site).
// Browsers usually block a pop-up nobody clicked for, so if it's blocked, the next click does it.
if (settings.autoBlank && window.top === window) {
	if (!openCloaked({ leave: true })) cloakOnNextGesture();
}

// Warm up in the background so the first navigation is fast.
ensureBooted().catch(() => {});
