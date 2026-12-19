# Jetstream

A web proxy that runs on **GitHub Pages** (or any static host). It uses
[Scramjet](https://github.com/MercuryWorkshop/scramjet) 2.1, Mercury Workshop's successor to
Ultraviolet. Scramjet rewrites pages with a WASM rewriter, so it handles modern sites such as
YouTube, Discord and Reddit better than Ultraviolet does.

## How it works

```
your browser ──▶ GitHub Pages (UI + service worker + Scramjet)
     │
     └─ encrypted TLS over WebSocket ──▶ Wisp server ──▶ the website
```

* **GitHub Pages** serves only static files: the UI, the service worker and the Scramjet bundles in `vendor/`.
* The **service worker** catches every request from the proxied page, and **Scramjet** rewrites the HTML, JS and CSS so the page keeps working inside the proxy.
* The requests leave the browser through a **Wisp server**, a small WebSocket relay. GitHub Pages can't run one, so the site connects to an external server. The default is `wss://wisp.mercurywork.shop/`, Mercury Workshop's public server. Three more public servers are built in as fallbacks. You can switch between them with the **VPN** button, or set your own in **⚙ Settings**.
* The transport (**libcurl.js** or **epoxy-tls**) does TLS *inside your browser*, so the Wisp server only relays encrypted bytes and can't read your traffic.

## Deploy to GitHub Pages

1. Create a new repository on GitHub, for example `jetstream`.
2. Upload every file in this folder, including `vendor/` and the hidden `.nojekyll` file.
   ```powershell
   git init; git add .; git commit -m "Jetstream proxy"; git branch -M main
   ```
   ```powershell
   git remote add origin https://github.com/<you>/jetstream.git; git push -u origin main
   ```
3. In the repo, open **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, then select `main` and `/ (root)`, and click Save.
4. After about a minute, the site is live at `https://<you>.github.io/jetstream/`.

It works at a subfolder (`/repo/`) or at a root domain (`<you>.github.io`) with no configuration.

## Using it

* Type a URL or a search in the box. Searches go to your chosen engine.
* **Tabs:** use **+** for a new tab. Click a tab's **×** or middle-click the tab to close it. Each tab has its own history.
* **Start page:** a clock, the search box, your shortcut tiles and **Jump back in** (the last sites you visited). Click **Edit shortcuts** to add or remove shortcuts; they're saved in your browser. Press <kbd>/</kbd> to jump to the search box. **Customize** (bottom right) switches the background, the Matrix code colour and what the page shows, without opening Settings.
* **VPN** (the shield button): shows the Wisp server your browsing goes through and the city sites see you in. Pick another server or **Automatic**. Each server's response time is measured when the panel opens, and the current page reloads through the new server. It covers Jetstream tabs only, not the rest of your computer. The servers are Mercury Workshop and Anura (San Jose), Terbium (Reston), Definitely Science (Miami), Lunaar (Seattle), DayDreamX (Beauharnois, Canada) and PeteZah (Montreal, Canada).
* **Settings** (⚙, or Alt+,) open as a tab at `jetstream://settings`. Changes apply immediately. The top of the page previews your background and shows the theme, background and search engine in use; the chosen background's own settings sit in one box under its tiles. They cover:
  * search engine (or a custom search URL) and language;
  * the background: rain, a still picture, a colour gradient, one of ten animated effects (Matrix, Starfield, Aurora, Constellation, Snow, Waves, Fireflies, Lava lamp, Synthwave, Fireworks), three wallpapers from [Lively Wallpaper](https://github.com/rocksdanister/lively) (Parallax, Fluid, Snowy window), three effects from [the weather app by Lively's author](https://github.com/rocksdanister/weather) (Clouds, Windy fog, Tunnel), Jellyfish or off. **Parallax** uses [Parallax.js](https://github.com/wagerfield/parallax) (MIT) to move layered scenes with the pointer or a phone's tilt: mountains, a city, space, the Parallax.js pentagons or your own picture. **Fluid** is [WebGL Fluid Simulation](https://github.com/PavelDoGreat/WebGL-Fluid-Simulation) by Pavel Dobryakov (MIT): move the pointer to stir it; splashes, size, fade and glow are adjustable. **Snowy window** is [rocksdanister/snow](https://github.com/rocksdanister/snow) (CC BY-NC-SA 3.0): snow falling past a window over your picture, with amount, speed, blur, flake colour and pointer parallax. **Clouds** is a flight through coloured clouds (light, size, speed), **Windy fog** blows fog over your picture (amount, colour, speed) and **Tunnel** flies through your picture (round or square, speed). **Jellyfish** is [Medusae](https://github.com/milcktoast/particulate-medusae) by Ash Weeks (Artistic License 2.0): a simulated jellyfish that you can nudge with a click, with size and turning. **Matrix** has its own settings: code colour or rainbow, characters (katakana, binary, hexadecimal, letters, symbols or your own text), speed, character size, density, trail length and glow. Starfield, Aurora, Constellation, Waves, Fireflies, Lava lamp, Synthwave and Fireworks have speed, amount and colour (the accent colour or one of their own). **Snow** is [Snowflakes](https://github.com/hcodes/snowflakes) by Denis Seleznev (MIT): real six-sided flakes over a picture (the gallery, your own upload or a link, like Rain and Picture) or a colour gradient, with flake colour, amount, speed, size, wind and spin. You can upload your own picture or paste an image link. Rain amount, speed, drop size, blur, lightning, dimming and the accent colour are adjustable. The rain is drawn at up to 30 fps unless **Unlimited frame rate** is on, which draws it at the screen's full refresh rate;
  * the clock, greeting, date and shortcuts on the start page (shortcuts can be renamed and reordered);
  * speed options: Lite mode, saved images, ad blocking, preconnect and parallel downloads;
  * privacy options: history, clearing cookies, a tab disguise, about:blank mode and a panic key;
  * the Wisp server and transport, with a server speed test;
  * export, import and reset.
* **History** (🕘, or Alt+Y) opens at `jetstream://history`. You can search it and delete entries. It can be turned off.
* **AI** (✨ in the toolbar, or Alt+I) opens at `jetstream://ai`: free AI tools that work through the proxy without an account: Duck.ai, ChatGPT, Gemini, Grok, DeepAI, Pi, HuggingChat, Arena, Kimi, Z.ai and Venice for chat, Felo, Brave Ask and Andi for search, and Raphael and DeepAI for images. A **Best without signing in** section picks the strongest five. Same layout as Games (search, favourites, recently used). With ad blocking on, closable "Sign in with Google" pop-ups are hidden too; sign-ins a site requires are not touched. Duck.ai is also a start-page shortcut.
* **Games** (🎮 in the toolbar, the start page footer, or Alt+P) opens at `jetstream://games`: popular free browser games (Subway Surfers, Retro Bowl, Slither.io, Smash Karts, Narrow.One, Pac-Man, Slow Roads, 2048, Tetris, chess, solitaire, Neal.fun and more) with a sidebar (search, categories, favourites, recently played, random pick) and each game's own picture, read through the proxy and remembered for a week. *All games* opens with a **Game of the day** banner (a different pick each day, with Play, Random game and a favourite star), then **Continue playing** and one sideways-scrolling row per category with **See all**. Each one was checked to load through the proxy; they are made and hosted by their own developers.
* **Classics** (the first category on the Games page, in an arcade look: marquee, scanlines, chunky frames, in your theme's font): DOOM, Wolfenstein 3D, Duke Nukem 3D, Heretic, Commander Keen, Duke Nukem II, Jill of the Jungle, Jazz Jackrabbit: Holiday Hare, Scorched Earth, One Must Fall 2097, the Space-Invaders-style Galactix, Raptor, Rise of the Triad, Blake Stone, Death Rally, Epic Pinball, Zone 66, Jetpack, Cosmo's Cosmic Adventure, Bio Menace, Crystal Caves, Monster Bash, Xargon and Halloween Harry (shareware episodes), Tyrian 2000, SkyRoads and Liero (given away in full by their makers), Prince of Persia and Lemmings (official demos), all in the Internet Archive's DOS emulator, free NES homebrew (Alter Ego, Lawn Mower, Another NES Snake) in its NES emulator, plus the official free Tetris and Google's Pac-Man, Snake, Minesweeper and Solitaire. Shareware, demos and freeware were made to be shared freely; full commercial games and Nintendo/console ROMs aren't included. Play cartridges you own in chimiNES or on the Emulators page.
* **My games**: chimi's own games. **GodForge** (a pixel-art god simulator in WebAssembly), **Wasteland RPG** (a post-apocalyptic terminal RPG) and **chimiNES** (a NES emulator) open from their GitHub Pages sites. **Neon Arcade**, **Business Clicker**, **Stock Market Simulator**, **Scam Clicker** and **Element Simulation** come with Jetstream in `play/chimi/` and open straight from this site, without the proxy. Neon Arcade's background music (`NABGM.mp3`, about 14 MB) is chimi's own.
* **Emulators** (the joystick in the toolbar, the start page footer, the *Emulators* button on the Games page, or Alt+E) opens at `jetstream://emulators`: consoles (chimiNES, RetroArch Web Player, webretro, EmulatorJS, Afterplay.io, GBA.ninja), computers (v86, Infinite Mac, PCjs, js-dos) and archives (the Internet Archive's MS-DOS games and Internet Arcade, and Ruffle for Flash). Same layout as Games and AI. Console emulators play games you load yourself: use copies of games you own.
* **GameDistribution games** on the Games page: a *GameDistribution* group in the sidebar with *New games* and about 16 categories (Casual, Puzzle, Racing & driving, Shooter, Sports and more), plus a *New on GameDistribution* row on *All games*. They are read live from [GameDistribution](https://gamedistribution.com)'s public catalogue, which it publishes for other sites to embed, 60 at a time with **Show more**. The catalogue lists the newest games first. The **search box searches the whole catalogue** (about 21,800 games) and Jetstream's own list: best title matches first, then tags and categories. Inside a GameDistribution category it searches that category. GameDistribution's feed can't search, so `pages/gd-index.json` holds every game's title, categories and tags (about 2 MB, about 850 KB as sent); it is loaded the first time you search. Games published after it was made are still found, because the page also reads the newest pages of the feed. Rebuild the index now and then with `node update-gd-index.mjs`. A game opens at its own address (`html5.gamedistribution.com/<id>/`), which holds just that game, so nothing else loads with it. GameDistribution shows its cookie choice and may show an ad before a game; that's how its developers are paid. Dress-up, Care, Art and Educational games (by genre, title or tags) are left out of the lists and search. GameDistribution games you favourite or play are remembered in Favorites and Recently played.
* **YouTube plays on a front-end**, [Invidious](https://invidious.io) at `inv.nadeko.net` by default. YouTube asks
  visitors coming from the public Wisp relays to "confirm you're not a bot" and won't send them videos, so YouTube
  addresses (typed ones, the shortcut, `youtu.be` links, Shorts, links and embedded players on other pages) open the
  same video, search, channel or playlist on the front-end, which fetches and streams the video through its own
  servers. If a video won't start on Invidious, pick another server from its **Switch Proxy** list. Change the
  front-end or turn it off in Settings → General → *YouTube front-end*: Invidious, [SmartTube Web](https://chimithechango.github.io/SmartTubeWeb/),
  any other Invidious or Piped address, or off. SmartTube Web gets YouTube links in its own form (watch, search,
  playlists, channels, Shorts, trending); it needs a video source set up in its own settings, and its YouTube player
  usually meets the "not a bot" check through the relays, so Invidious stays the default.
  Running your own Wisp server at home is the other fix (see below).
* **Shorts on Invidious:** Shorts links and channel Shorts tabs open on Invidious, and YouTube's Shorts feed opens a
  search for Shorts. A vertical video gets a tall player that fits the window and loops. When you open a Short from
  a channel's Shorts tab, **▲ / ▼** buttons (or the ↑ / ↓ keys) move to the previous or next Short (`lib/invidious.js`).
* **Invidious looks like Jetstream:** a dark theme in your accent colour, a floating liquid-glass search bar,
  the "Switch Proxy" servers as chips (the one in use is highlighted), rounded video cards and player.
* **Look:** the tabs and toolbar float over the background as one rounded liquid-glass panel, pages open in a
  rounded card, the address bar is a pill, and shortcuts are app-style icons. The start page, loading screen,
  footer and pop-up note use liquid glass with darker tints so text stays readable on bright pictures.
* **Glass style** (Settings → Look): **Jetstream** is the light SVG glass above (Chromium browsers only).
  **Liquid Glass UI** draws the glass with WebGL instead: a frosted face, and buttons that swell under the
  pointer. It works in any current browser but uses more of the graphics card. It shows the still picture through
  the glass, not the rain, and the built-in pages keep the Jetstream style.
* **Chat** (💬 in the toolbar, the start page footer, or Alt+C) opens at `jetstream://chat`.
  * **Profile:** the first time, you pick a username (2–24 characters), a profile picture and a short description (up to 200 characters). Change them any time with the profile button at the top left. Pictures are cropped to a square and shrunk to about 10 KB. A number tag such as `#0CWi` after each name tells apart people with the same name. Click anyone's name or picture to see their profile, or to **Mute** them (hides their messages on your device).
  * **Public rooms:** General, Games, Music and Help are built in. Use **+** next to *Public rooms* to create one that everyone sees in the list. Whoever created a room can delete it.
  * **Private rooms:** use **+** next to *Private rooms*. They aren't listed anywhere. Creating one copies an **invite code**; send it to the people you want in. They join with **Join with an invite code**. Everything in a private room is encrypted with a key made from the code, so the relay and anyone without the code can't read it.
  * **Direct messages:** click someone's name or picture and choose **Message**. Conversations are listed under *Direct messages*, with a dot (and a pop-up note) when something new arrives, even if it was sent while you were away. Only the two of you can find or read a conversation: each browser has an encryption key whose public half is in its signed profile, and the two keys make a shared secret that both names the conversation on the relay and encrypts it. The relay can see that one ID sent another a message, but not what it says. **Close** removes a conversation from your list until they message you again.
  * The last 50 messages each person sent in a room (from the past 14 days) stay visible to people who join later. You can delete your own messages. **N online** shows who's in the room right now.
  * **How it works:** GitHub Pages can't run a chat server, so chat goes through a free public MQTT relay over `wss://` (`broker.emqx.io` by default, with HiveMQ and Mosquitto as fallbacks; pick one, or your own broker, with **Server** at the bottom left). Everyone has to use the same server to see each other. Each browser makes its own signing key: your profile and messages are signed with it, so nobody else can post as you. Your profile is tied to this browser, so clearing site data gives you a new one. Public rooms and profiles are readable by anyone, so don't post anything private there. The code is in `pages/chat.js` and `lib/mqtt.js`.
* **Side dock**: a liquid glass column of buttons on the edge of the window for the start page, Games, Emulators, AI, Chat, History, VPN and Settings, with the page you are on highlighted. Its arrow slides it out of the way to a small handle. Settings → Background & look → Side dock puts it on the right or left edge, or turns it off.
* **Pinned tabs**: right-click a tab → **Pin tab** (or Alt+Shift+P) to keep it at the start of the tab strip as just its icon. Pinned tabs come back every time [jetstream] opens, and Alt+W, middle-click and *Close other tabs* leave them alone.
* **Tab islands**: groups of tabs with a colour and an optional name. Links opened in a new tab join the page they came from (switch that off in Settings → Search & general). Drag a tab onto another to make an island, between tabs to move it, or use the right-click menu. Click an island's handle to fold it up; right-click the handle to name it, recolour it, ungroup it or close it; drag the handle to move the whole island.
* **Suggestions while typing**: the address bar and the start page's search box suggest open tabs, shortcuts, Jetstream's pages and history. ↑/↓ and Enter, or click. Looked up on the device only; Settings → Search & general turns them off.
* **Reopen closed tab** (Alt+Shift+T, or right-click the tab strip) puts a tab back where it was, in its island. The last 25 are kept until [jetstream] is closed. **Alt+Q** jumps back to the tab you were on before.
* **Page zoom** (Alt+Plus, Alt+Minus, Alt+0, or the right-click menu) is remembered per site. The address bar shows it when it isn't 100%; click that to reset it.
* **Mute tabs**: a speaker shows on tabs that make sound; click it, press Alt+M or right-click the tab. Works for videos, music and Web Audio games. Players embedded straight from another site (such as SmartTube's YouTube player) can't be reached.
* **Pop out video** (Alt+V, or the right-click menu) keeps a page's video on top in a small window while you do something else.
* **Split view**: two tabs side by side. Click the split button in the toolbar or press **Alt+S** to split the current tab with the one you used last; right-click a tab for **Open in split view**, or a link for **Open link in split view**. Drag the divider to resize (double-click it for equal halves). Clicking a half makes it the active tab, so the address bar and buttons act on it. Needs a window at least 700 px wide.
* **Background gallery** (Settings → Background & look, with Rain or Picture): 30 landscape photos (mountains, forests, water, deserts and fields, cities) to put behind the rain or show as a still picture. They load through the proxy like any picture link. The theme pictures are under *From themes*.
* **Paste pictures:** copy a picture and press **Ctrl+V** on the start page or in Settings to make it your background. In Settings, pasting while pointing at the tab icon row sets the icon instead, and in Chat's profile window it becomes your profile picture. Each of those also has a **Paste** button. Websites get pasted pictures as usual.
* **Themes** (the palette in the start page footer, *Themes* in Customize, or Settings → Background & look) open at `jetstream://themes`, with groups (From games, Dark, Light, Animated) and a search box: 54 one-click looks that change colours, fonts, accent and background: [jetstream], Classic, Daylight, Midnight, Terminal, Neon, Sunset, Ocean, Forest, Paper, Retro, Matrix, Arctic, Twilight, Espresso, Crimson, Solar, Mint, Lavender, Winter (with falling snow), Pixel, Game Boy, Vaporwave, Cyberpunk, Sakura, Abyss, Lava, Galaxy, Blueprint, Prism, Arcade, Amber CRT, Northern Lights, Noir, Neo Tokyo, Dune, Starchart, Candy Pop, Glitch, Mono, Steampunk, Bubblegum, Hitman (black and red, with a barcode beside the time), GTA VI (a Vice City sunset, with the clock in the logo's gradient), Half-Life (the Citadel over a hazy city, with the clock in the suit's orange HUD), Portal (GLaDOS in the overgrown lab, in portal blue and orange), Doom (the Slayer in Hell, with a molten clock and titles in lettering drawn after the logo by `make-doom-font.py`), Minecraft (a savanna sunrise, with bevelled blocks and a pixel font drawn by `make-blocks-font.py`), Modern Warfare 4 (black and gold, with two pictures that take turns on each new start page, or pick one under **Theme picture** on the Themes page or in Customize), Death Stranding (a porter by a cold river, with thin type and cargo yellow), Red Dead Redemption 2 (a rider at dusk, with worn print lettering drawn by `make-frontier-font.py`), Borderlands (northern lights over a snowy junkyard, with thick comic outlines), Boneworks (null bodies in a dark hall, with the clock on a torn hazard-stripe banner) and 007 First Light (a gold clock in 007-style digits that ends in a pistol, like the logo; the digits are drawn by `make-firstlight-font.py`). 007 First Light, Hitman, GTA VI, Half-Life, Portal, Doom, Minecraft, Modern Warfare 4, Death Stranding, Red Dead Redemption 2, Borderlands, Boneworks and Cyberpunk bring their own picture (`backgrounds/`); the picture you had comes back when you pick another theme. Those thirteen also have 40 greetings each in place of "Good morning" (`lib/greetings.js`), a new one every time you open the start page. The game themes use the game's own font where it's free (Rajdhani for Cyberpunk, whose clock has lettering drawn after the logo by `make-cyberpunk-font.py`, and at random moments garbles into torn cyan slices and back (`lib/garble.js`; not with reduced motion), Rajdhani and Arya for 007 First Light) or the closest free one (Inter Tight for Hitman, Passion One and Jost for GTA VI, Gidole and Bahnschrift or Barlow for Half-Life, Archivo for Portal, Saira for Modern Warfare 4, Hind, DM Mono and Montserrat for Death Stranding, Anton and Sofia Sans Condensed for Borderlands, Outfit and Barlow Semi Condensed for Boneworks, Chakra Petch under Doom's own lettering, Zilla Slab under Red Dead Redemption 2's); Minecraft's pixel font is drawn for the theme. Picking a theme also switches to its fonts; after that, **Fonts** (Settings → Fonts) lets you pick the interface font from 27 (or any Google Fonts family by name), give the start page clock its own font, and scale the text from 85% to 125%; fonts are loaded from Google Fonts only when chosen (`lib/fonts.js`). The Games page opens with a rotating spotlight of five games, "browse by genre" tiles and wide "continue playing" tiles. Text across the interface is lowercase by default (switch it off under **Lowercase text**), and the app calls itself [jetstream], with a pixel rain cloud as its icon (`icons/jetstream.png`). The Emulators page has a CRT-style featured player, a "surprise me" button and filters by console. **Layout** is set separately and stays the same when you change theme: Floating, Classic (tabs on top, edge to edge), Compact (one row), toolbar at the bottom, or vertical tabs in a sidebar. The built-in Settings, History, Games and AI pages follow the theme too. Colours live in `themes.css` and `pages/pages.css`.
* **Theme playground** (the *Playground* button on the Themes page): build your own theme out of parts of the others. Background, colours, accent, clock & titles, text, shapes & glass, tabs & toolbar, search & buttons and greetings can each come from a different theme, with a live preview of the start page beside the choices. You can also pick your own accent, panel and text colours, keep the background you have now, start from a theme, or press *Surprise me*. **Save and use** keeps it under *Your themes*, where you can edit or delete it; *Export* in Settings includes your themes. `lib/theme-mix.js` reads the rules from `themes.css` and `pages/pages.css` and sorts them by what they style, so new themes appear in the playground by themselves. Your themes are kept in this browser (`jetstream:themes`).
* **Right-click menu:** a Chrome-style menu on pages: Back, Forward, Reload, Save as, Print, Copy page address, Open in new tab, Translate (through Google Translate, when the page isn't in your language), **Force dark page**, View page source and Inspect. Links, pictures and selected text get their own items (open in new tab, copy address, save or copy the picture, search for the text), and right-clicking a tab gives New tab, Reload, Duplicate, Close and Close other tabs. Text boxes, pages with their own menu, and Shift + right-click keep the browser's menu.
* **Force dark page** inverts a light site's colours (pictures and videos keep theirs). It's remembered per site.
* **Devtools:** **Inspect** (or Alt+Shift+I) opens [Eruda](https://github.com/liriliri/eruda) inside the page: Elements, Console, Network, Resources and Sources for the site itself, which Chrome's own DevTools can't reach through the proxy. To leave them, click **Close devtools** at the top right of the page, press Alt+Shift+I again, use the gear button, or choose **Close devtools** from the right-click menu; this takes them off the page completely. **View page source** opens the page's original HTML in a tab.
* **☆** in the address bar adds the current page to your start-page shortcuts.
* **Keyboard:** Alt+T new tab, Alt+W close, Alt+1…9 switch tab, Alt+L address bar, Alt+←/→ back/forward,
  Alt+R reload, Alt+H start page, Alt+D shortcut, Alt+C chat, Alt+E emulators. Double-click a tab to duplicate it.
* **Language:** pick one in Settings. Searches use that language and region, and every site receives it as `Accept-Language`, so results don't follow the Wisp server's location.
* Deep link: `https://<you>.github.io/jetstream/#https://example.com`
* **GitHub Pages sites** work with any capitalisation: `you.github.io/my-game` opens `you.github.io/My-Game`. If GitHub says the page doesn't exist, Jetstream looks up that account's repositories and retries with the right spelling. Pages on the same site as Jetstream load directly, without the proxy.
* **Cloaking is always on.** On every visit Jetstream moves itself into a tab whose address bar shows `about:blank`, and the original tab turns into an empty `about:blank` page with `location.replace` (no Google or other site loads), so it leaves no history entry and Back can't return to Jetstream. To use the original technique instead, set **Original tab** to **Redirect to a website** in Settings → Privacy; the tab then goes to Google, or to your own **Redirect URL**. If the browser blocks the pop-up, your first click does it instead (or use the **eye** button). Opening the site still leaves one entry in the browser history (no website can prevent that). To avoid even that, use the **Open without a history entry** bookmark in Settings → Privacy: it opens about:blank on whatever site you are on and loads Jetstream in a frame inside it, which browsers do not list in history.
* The tab always wears a disguise title and icon (Google Classroom unless you pick another in Settings). There are 26 presets: Google apps (Drive, Docs, Slides, Sheets, Forms, Gmail, Meet, Calendar, Keep, Search), school sites (Canvas, Schoology, Clever, Khan Academy, IXL, Desmos, Quizlet, Kahoot!, Quizizz, Blooket, Gimkit, Edpuzzle, CommonLit, BrainPOP) and Wikipedia, or set your own title and icon.

## Speed tips

* **Search engine matters most.** Through the proxy, Bing and Brave results load in about 1 s and
  DuckDuckGo in about 1.5 s. Google often takes 3–15 s because its results pages make many more requests.
* **Chromebooks:** Settings → Performance → *Lite* (on automatically for Chromebooks and low-end
  devices) renders the rain at low resolution and drops the background blur behind panels.
* **Wisp server:** leave it empty to use whichever public server answers first. A server close to you
  (see below) is the single biggest speed-up, because every new connection costs several round trips to it.
* The proxy opens connections to your search engine's servers ahead of time, so the first search doesn't pay for them.
* **Images:** pages served through a service worker skip the browser's HTTP cache, so Jetstream keeps its own
  cache of images, fonts and long-lived scripts and styles (`lib/cache.js`, using Cache Storage). Revisited pages load them
  from the device instead of through the relay. Requests to about 280 ad and tracker networks (and a few
  ad paths on any site) are answered locally (`lib/blocklist.js`); `lib/adhide.js` hides the gaps ads leave,
  removes sponsored search results and skips YouTube video ads. More parallel connections are allowed, so
  image-heavy pages fill in faster.
* **Faster scripts** (on by default) turns off Scramjet's per-script source maps, which make every
  rewritten script bigger and slower to start.
* Pages keep their `<!DOCTYPE html>` in front of Scramjet's injected scripts. Without it the browser
  falls back to "quirks mode" layout, which broke sites such as DuckDuckGo image search (the results
  were hidden behind a full-screen filter bar).

## Running your own Wisp server (recommended)

Public Wisp servers can be slow, rate-limited or blocked. Running your own takes one command on any
machine or VPS with Node.js:

```powershell
npx -p @mercuryworkshop/wisp-js wisp-js-server --port 6001
```

Put it behind HTTPS (for example Caddy, nginx or a Cloudflare Tunnel), because a GitHub Pages site
can connect only to `wss://` servers. Then enter `wss://your-domain/` in Settings. Other Wisp servers
also work, such as [epoxy-server](https://github.com/MercuryWorkshop/epoxy-tls) (Rust) and
[wispurr](https://www.npmjs.com/package/wispurr) (Go).

## Testing locally

Service workers need `localhost` or HTTPS:

```powershell
npx http-server -p 8080 -c-1
```

Then open http://localhost:8080.

## Updating Scramjet

```powershell
node update-vendor.mjs
```

This downloads the latest Scramjet, the controller and both transports from npm into `vendor/`.
Scramjet and the controller must have the same major.minor version.

## Files

| File | Purpose |
|---|---|
| `index.html`, `style.css`, `app.js` | UI, settings, controller setup |
| `sw.js` | Service worker that routes proxied requests to Scramjet |
| `404.html` | Catches proxied pages opened outside the proxy (a new browser tab, a pop-up, a stale link) and reopens them inside Jetstream |
| `lib/sound.js` | Mutes tabs and spots which ones are making sound; added to every page |
| `update-gd-index.mjs` | Rebuilds `pages/gd-index.json`, the search index of GameDistribution's catalogue |
| `play/chimi/` | chimi's HTML games, which open straight from Jetstream's site |
| `pages/` | Built-in pages: settings, history, games, emulators, AI and chat. They talk to `app.js` through `window.Jetstream`. |
| `lib/` | MQTT client for chat (`mqtt.js`), resource cache, ad/tracker blocklist and ad hiding (`adhide.js`), IndexedDB store (uploaded background), liquid glass effect, animated backgrounds (`fx.js`), `shims.js` (injected into proxied pages to restore APIs some sites need) |
| `rain/` | Rain shader, background image and its license; `rain.js` is a small WebGL host for the shader |
| `vendor/scramjet/` | Scramjet core and WASM rewriter |
| `vendor/controller/` | Scramjet controller (page, service worker, inject) |
| `vendor/libcurl/`, `vendor/epoxy/` | Wisp transports. Only the selected one is loaded. |
| `vendor/snowflakes/` | [Snowflakes](https://github.com/hcodes/snowflakes) (magic-snowflakes, MIT) for the Snow background, loaded only when Snow is on |
| `vendor/parallax/` | [Parallax.js](https://github.com/wagerfield/parallax) 3.1.0 (MIT) for the Parallax background; the scenes are drawn in `lib/parallax-bg.js` |
| `vendor/fluid/` | [WebGL Fluid Simulation](https://github.com/PavelDoGreat/WebGL-Fluid-Simulation) (MIT), adapted to run as the Fluid background (changes listed at the top of `fluid.js`) |
| `snow/` | Snowy window shader from [rocksdanister/snow](https://github.com/rocksdanister/snow) (CC BY-NC-SA 3.0, see `snow/LICENSE.txt`) and its WebGL host |
| `lively/` | Clouds, Windy fog and Tunnel shaders from [rocksdanister/weather](https://github.com/rocksdanister/weather) (CC BY-NC-SA 3.0, Apache 2.0 and MIT, see `lively/LICENSE.txt`) and their WebGL host |
| `vendor/medusae/` | [Medusae](https://github.com/milcktoast/particulate-medusae) (Artistic License 2.0) and three.js r72 (MIT) for the Jellyfish background, loaded in a frame only when Jellyfish is on |

## License

Scramjet, its controller and the transports are licensed under **AGPL-3.0**. If you host this
publicly, keep the source available, for example by keeping the repository public.

The rain effect (`rain/rain.frag`) is [Rain by rocksdanister](https://github.com/rocksdanister/rain),
based on "Heartfelt" by Martijn Steinrucken. It is licensed under **CC BY-NC-SA 3.0**: keep the credit,
don't use it commercially, and share changes to it under the same license. The background photo is
"Mountain Surrounded With Fog" by Stephan Seeber (Pexels). See `rain/LICENSE.txt`.

The liquid glass effect (`lib/liquid-glass.js`) adapts the SVG technique from
[liquid-glass by Archis Vaze](https://github.com/archisvaze/liquid-glass), **MIT License**,
Copyright (c) 2026 Archis Vaze. The full notice is at the top of that file. It only renders in
Chromium browsers (Chrome, Edge, Opera); others get the frosted look.

The other glass style (`lib/liquid-glass-gl.js`) is
[Liquid Glass UI by Bilal Abdullah Gürşen](https://github.com/bilalgursen/liquid-glass)
([liquidglass.onemorethink.dev](https://liquidglass.onemorethink.dev)), **MIT License**, Copyright (c) 2026
Bilal Abdullah Gürşen. It is bundled with React 19 (MIT) and a small wrapper so it works without React. It is
loaded only when that style is picked.

The background gallery photos are from [Unsplash](https://unsplash.com) (Unsplash License), served by [Lorem Picsum](https://picsum.photos). Pointing at a photo in Settings shows its photographer.

The devtools (`vendor/eruda/eruda.js`) are [Eruda](https://github.com/liriliri/eruda) 3.4.3, **MIT License**,
Copyright (c) liriliri. They are loaded into a page only when you open them.
