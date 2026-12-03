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
];
const tmp = mkdtempSync(join(tmpdir(), "jetstream-"));
execSync(`npm init -y && npm i --ignore-scripts ${pkgs.join(" ")}`, { cwd: tmp, stdio: "inherit" });

const nm = join(tmp, "node_modules", "@mercuryworkshop");
const copies = {
	"scramjet/dist/scramjet.js": "vendor/scramjet/scramjet.js",
	"scramjet/dist/scramjet.wasm": "vendor/scramjet/scramjet.wasm",
	"scramjet-controller/dist/controller.api.js": "vendor/controller/controller.api.js",
	"scramjet-controller/dist/controller.inject.js": "vendor/controller/controller.inject.js",
	"scramjet-controller/dist/controller.sw.js": "vendor/controller/controller.sw.js",
	"libcurl-transport/dist/index.js": "vendor/libcurl/index.js",
	"epoxy-transport/dist/index.js": "vendor/epoxy/index.js",
};
for (const [from, to] of Object.entries(copies)) {
	mkdirSync(join(to, ".."), { recursive: true });
	cpSync(join(nm, from), to);
	console.log("updated", to);
}
rmSync(tmp, { recursive: true, force: true });
