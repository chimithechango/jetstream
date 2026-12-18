// Refresh the files in vendor/ from npm. Run: node update-vendor.mjs
// Needs Node 18+. Installs into a temp folder, so nothing is added to this repo but vendor/.
import { execSync } from "node:child_process";
import { cpSync, mkdtempSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const pkgs = [
	"@mercuryworkshop/scramjet",
	"@mercuryworkshop/scramjet-controller",
	"@mercuryworkshop/libcurl-transport",
	"@mercuryworkshop/epoxy-transport",
	"eruda", // devtools inside proxied pages (Inspect)
	"magic-snowflakes", // the Snow background (github.com/hcodes/snowflakes)
	"parallax-js", // the Parallax background (github.com/wagerfield/parallax)
];
// vendor/fluid is not on npm: it is PavelDoGreat/WebGL-Fluid-Simulation, adapted by hand (see its header).
const tmp = mkdtempSync(join(tmpdir(), "jetstream-"));
execSync(`npm init -y && npm i --ignore-scripts ${pkgs.join(" ")}`, { cwd: tmp, stdio: "inherit" });

const nm = join(tmp, "node_modules");
const copies = {
	"@mercuryworkshop/scramjet/dist/scramjet.js": "vendor/scramjet/scramjet.js",
	"@mercuryworkshop/scramjet/dist/scramjet.wasm": "vendor/scramjet/scramjet.wasm",
	"@mercuryworkshop/scramjet-controller/dist/controller.api.js": "vendor/controller/controller.api.js",
	"@mercuryworkshop/scramjet-controller/dist/controller.inject.js": "vendor/controller/controller.inject.js",
	"@mercuryworkshop/scramjet-controller/dist/controller.sw.js": "vendor/controller/controller.sw.js",
	"@mercuryworkshop/libcurl-transport/dist/index.js": "vendor/libcurl/index.js",
	"@mercuryworkshop/epoxy-transport/dist/index.js": "vendor/epoxy/index.js",
	"eruda/eruda.js": "vendor/eruda/eruda.js",
	"magic-snowflakes/dist/snowflakes.min.js": "vendor/snowflakes/snowflakes.min.js",
	"magic-snowflakes/LICENSE": "vendor/snowflakes/LICENSE",
	"parallax-js/dist/parallax.min.js": "vendor/parallax/parallax.min.js",
	"parallax-js/LICENSE": "vendor/parallax/LICENSE",
};
for (const [from, to] of Object.entries(copies)) {
	mkdirSync(join(to, ".."), { recursive: true });
	cpSync(join(nm, from), to);
	console.log("updated", to);
}
rmSync(tmp, { recursive: true, force: true });
