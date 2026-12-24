// Writes the prerendered pages into web/dist, so the first paint is the final layout
// (no footer jump while the JS bundle loads):
// - privacy.html: the privacy page, title "Privacy · FairShare" and its canonical.
// - index.html: the home page in its default state (English, no recent trips). The empty shell
//   is kept as shell.html, which the Pages worker serves for SPA fallback routes (/t/<id>, unknown
//   pages) and the service worker uses as its offline fallback for those routes.
// A blocking script right after #app (web/src/prerender-boot.ts) re-renders the prerendered
// home before first paint when the visitor has Greek selected or saved recent trips.
import { copyFileSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "web/dist");
const empty = '<div id="app"></div>';

async function load(entry, name) {
  const bundle = join(DIST, name);
  await build({
    entryPoints: [join(ROOT, entry)],
    bundle: true,
    platform: "node",
    format: "esm",
    alias: { "@fairshare/domain": join(ROOT, "packages/domain/src/index.ts") },
    outfile: bundle,
    logLevel: "warning",
  });
  const mod = await import(pathToFileURL(bundle).href);
  rmSync(bundle);
  return mod;
}

const shell = readFileSync(join(DIST, "index.html"), "utf8");
if (!shell.includes(empty) || !shell.includes("<title>Fair Share</title>")) {
  throw new Error("prerender: built index.html shell changed shape");
}
writeFileSync(join(DIST, "shell.html"), shell);

const { privacyHtml } = await load("web/src/screens/privacy.ts", ".privacy-ssr.mjs");
writeFileSync(
  join(DIST, "privacy.html"),
  shell
    .replace("<title>Fair Share</title>", "<title>Privacy · FairShare</title>")
    .replace("</head>", '  <link rel="canonical" href="https://pithelo.com/fairshare/privacy" />\n  </head>')
    .replace(empty, `<div id="app">${privacyHtml()}</div>`),
);

const { homeHtml } = await load("web/src/screens/home.ts", ".home-ssr.mjs");
await build({
  entryPoints: [join(ROOT, "web/src/prerender-boot.ts")],
  bundle: true,
  format: "iife",
  target: "es2020",
  minify: true,
  alias: { "@fairshare/domain": join(ROOT, "packages/domain/src/index.ts") },
  outfile: join(DIST, "prerender-boot.js"),
  logLevel: "warning",
});
// The boot script path is relative to this file's folder, not to <base>, so it also resolves
// when the page is served under pithelo.com/fairshare/.
writeFileSync(
  join(DIST, "index.html"),
  shell.replace(empty, `<div id="app">${homeHtml("https://pithelo.com/fairshare/")}</div>\n    <script src="./prerender-boot.js"></script>`),
);
console.log("prerendered web/dist/privacy.html and web/dist/index.html (shell kept as shell.html)");
