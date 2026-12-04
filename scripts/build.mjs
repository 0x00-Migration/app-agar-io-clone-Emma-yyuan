// Rebuilds the generated parts of this app from upstream/ + patches/:
//
//   index.html, public/, icon.png   the game page (upstream src/client, client JS bundled by webpack)
//   src/vendor/agar-server.mjs      the game server (upstream src/server + config.js and their npm
//                                   dependencies bundled into one ES module)
//
// Usage (from the project root, needs git, Node.js/npm and Bun):
//   git submodule update --init
//   bun scripts/build.mjs
//
// The outputs are committed, so `acdev build` needs no network and no npm install.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const root = resolve(import.meta.dir ?? new URL(".", import.meta.url).pathname, "..");
const work = join(root, ".build", "upstream");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

function run(command, args, cwd) {
	console.log(`> ${command} ${args.join(" ")}  (in ${cwd})`);
	const result = spawnSync(command, args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
	if (result.status !== 0) throw new Error(`${command} ${args.join(" ")} failed with ${result.status}`);
}

if (!existsSync(join(root, "upstream", "package.json"))) {
	throw new Error("upstream/ is empty: run git submodule update --init first");
}

// 1. A clean copy of upstream (without .git) with our patches applied. The copy gets
//    its own git repository, so `git apply` does not resolve paths against this one.
rmSync(join(root, ".build"), { recursive: true, force: true });
mkdirSync(work, { recursive: true });
cpSync(join(root, "upstream"), work, {
	recursive: true,
	filter: (source) => !/[\\/]\.git$/.test(source) && !/[\\/]node_modules$/.test(source),
});
run("git", ["init", "-q"], work);
const patches = readdirSync(join(root, "patches")).filter((name) => name.endsWith(".patch")).sort();
for (const patch of patches) run("git", ["apply", "--verbose", "--whitespace=nowarn", join(root, "patches", patch)], work);

// 2. Dependencies. Upstream's package-lock.json is out of step with package.json
//    (npm ci refuses it), so npm install, which still follows the lock where it can.
//    --ignore-scripts: the only install script is sqlite3's native build, and the
//    patched server no longer uses sqlite3.
run(npm, ["install", "--no-audit", "--no-fund", "--ignore-scripts"], work);

// 3. The page: upstream's gulp build copies src/client and bundles src/client/js/app.js
//    with webpack (production, Babel); the same steps without gulp.
const dist = join(root, ".build", "dist");
cpSync(join(work, "src", "client"), dist, {
	recursive: true,
	filter: (source) => !/[\\/]js[\\/][^\\/]+\.js$/.test(source),
});
// webpack's own API (upstream drives it through webpack-stream; webpack-cli is not a
// dependency, and `npx webpack` would stop to ask whether to install it).
const webpackScript = `
const webpack = require("webpack");
const config = require("./webpack.config.js")(true);
config.output = { ...config.output, path: ${JSON.stringify(join(dist, "js"))} };
webpack(config, (error, stats) => {
  if (error || stats.hasErrors()) { console.error(error || stats.toString("errors-only")); process.exit(1); }
  console.log(stats.toString({ colors: false, modules: false, assets: true }));
});`;
writeFileSync(join(work, "build-client.cjs"), webpackScript);
run("node", ["build-client.cjs"], work);
rmSync(join(root, "public"), { recursive: true, force: true });
cpSync(dist, join(root, "public"), { recursive: true });
renameSync(join(root, "public", "index.html"), join(root, "index.html"));
// acdev 1.2.x bundles index.html from the project root and finds public/ files
// only through paths that start with "/" (public/ is served at the app root).
const page = join(root, "index.html");
writeFileSync(page, readFileSync(page, "utf8").replace(/(src|href)="(?:\.\/)?(js|css|img|audio)\//g, '$1="/$2/'));

// 4. The server.
mkdirSync(join(root, "src", "vendor"), { recursive: true });
run(
	"bun",
	["build", join(work, "src", "server", "server.js"), "--target=node", "--format=esm", "--outfile", join(root, "src", "vendor", "agar-server.mjs")],
	work,
);

console.log("done: index.html, public/ and src/vendor/agar-server.mjs are up to date");
