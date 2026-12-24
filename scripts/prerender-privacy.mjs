// Writes web/dist/privacy.html: the built shell with the privacy page already rendered,
// so the first paint is the final layout (no footer jump while the JS bundle loads).
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "web/dist");
const bundle = join(DIST, ".privacy-ssr.mjs");

await build({
  entryPoints: [join(ROOT, "web/src/screens/privacy.ts")],
  bundle: true,
  platform: "node",
  format: "esm",
  alias: { "@fairshare/domain": join(ROOT, "packages/domain/src/index.ts") },
  outfile: bundle,
  logLevel: "warning",
});
const { privacyHtml } = await import(pathToFileURL(bundle).href);

const shell = readFileSync(join(DIST, "index.html"), "utf8");
const empty = '<div id="app"></div>';
if (!shell.includes(empty) || !shell.includes("<title>Fair Share</title>")) {
  throw new Error("prerender-privacy: built index.html shell changed shape");
}
const html = shell
  .replace("<title>Fair Share</title>", "<title>Privacy · FairShare</title>")
  .replace("</head>", '  <link rel="canonical" href="https://pithelo.com/fairshare/privacy" />\n  </head>')
  .replace(empty, `<div id="app">${privacyHtml()}</div>`);
writeFileSync(join(DIST, "privacy.html"), html);
console.log("prerendered web/dist/privacy.html");
