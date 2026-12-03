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
* The requests leave the browser through a **Wisp server**, a small WebSocket relay. GitHub Pages can't run one, so the site connects to an external server. The default is `wss://wisp.mercurywork.shop/`, Mercury Workshop's public server. You can change it in **⚙ Settings**.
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
* **Start page:** shows a rainy-window animation, a clock and shortcut tiles. Click **Edit** to add or remove shortcuts. Shortcuts are saved in your browser.
* **Language:** pick one in **⚙ Settings → Language**. Searches use that language and region, and every site receives it as `Accept-Language`, so results don't follow the Wisp server's location.
* Deep link: `https://<you>.github.io/jetstream/#https://example.com`
* The **eye** button in the toolbar opens the proxy in a tab whose address bar shows `about:blank` and which isn't saved in history.

## Speed tips

* **Search engine matters most.** Through the proxy, Bing and Brave results load in about 1 s and
  DuckDuckGo in about 1.5 s. Google often takes 3–15 s because its results pages make many more requests.
* **Chromebooks:** Settings → Performance → *Lite* (on automatically for Chromebooks and low-end
  devices) renders the rain at low resolution and drops the background blur behind panels.
* **Wisp server:** leave it empty to use whichever public server answers first. A server close to you
  (see below) is the single biggest speed-up, because every new connection costs several round trips to it.
* The proxy opens connections to your search engine's servers ahead of time, so the first search doesn't pay for them.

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
| `404.html` | Sends stale proxied URLs back to the home page |
| `rain/` | Rain shader, background image and its license; `rain.js` is a small WebGL host for the shader |
| `vendor/scramjet/` | Scramjet core and WASM rewriter |
| `vendor/controller/` | Scramjet controller (page, service worker, inject) |
| `vendor/libcurl/`, `vendor/epoxy/` | Wisp transports. Only the selected one is loaded. |

## License

Scramjet, its controller and the transports are licensed under **AGPL-3.0**. If you host this
publicly, keep the source available, for example by keeping the repository public.

The rain effect (`rain/rain.frag`) is [Rain by rocksdanister](https://github.com/rocksdanister/rain),
based on "Heartfelt" by Martijn Steinrucken. It is licensed under **CC BY-NC-SA 3.0**: keep the credit,
don't use it commercially, and share changes to it under the same license. The background photo is
"Mountain Surrounded With Fog" by Stephan Seeber (Pexels). See `rain/LICENSE.txt`.
