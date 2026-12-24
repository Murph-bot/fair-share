#!/usr/bin/env node
// CLS budget for the built FairShare output as visitors see it on pithelo.com/fairshare.
// Run after `npm run build:pages`:  node scripts/check-cls-budget.mjs [distDir] [out.json]
// Serves web/dist under /fairshare/ behind a copy of pithelo's proxy shell (bar + finale footer,
// captured from the live page on 24 Dec 2026) and fails if /fairshare/privacy has CLS >= 0.05
// on desktop 1440x900 or mobile 390x844 under normal, slow JS, slow CSS, slow font, or 4x CPU loads.
// /fairshare/ is printed for information only: it is still client-rendered.
import { chromium } from "playwright";
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = resolve(process.argv[2] || join(ROOT, "web/dist"));
const OUT = process.argv[3];
const BUDGET = 0.05;
const RUNS = 3;

const BAR = `<style>
@font-face{font-family:'Commissioner';font-weight:100 900;font-display:swap;src:url('/fonts/family-commissioner-latin.woff2') format('woff2')}
.pithelo-bar{background:#f5f5f2;color:#121212;font:400 16px/1.5 'Commissioner',system-ui,sans-serif}
.pithelo-bar *{box-sizing:border-box;margin:0;padding:0}
.pithelo-bar .pithelo-wrap{max-width:1200px;margin:0 auto;padding:0 24px}
.pithelo-bar header{display:flex;flex-wrap:wrap;gap:16px;align-items:baseline;justify-content:space-between;padding:24px 0;border-bottom:1px solid #121212}
.pithelo-bar .pithelo-brand{font-weight:800;font-size:26px;line-height:1.5;letter-spacing:-.02em;color:#121212;text-decoration:none}
.pithelo-bar nav{display:flex;flex-wrap:wrap;gap:0 24px;font-size:16px}
</style><div class="pithelo-bar"><div class="pithelo-wrap"><header><a class="pithelo-brand" href="/">pithelo<i>.</i><small>FairShare</small></a><nav aria-label="Pithelo"><a href="/archive">Archive</a><a href="/about">About</a><a href="/status">Status</a><a href="/work-with-me">Work with me</a><a href="/rss">RSS</a></nav></header></div></div>`;
const FINALE = `<style>
[data-pithelo-embed] .finale:not(.pithelo-finale){display:none}
.pithelo-finale{background:#f5f5f2;color:#121212;font:400 16px/1.5 'Commissioner',system-ui,sans-serif;overflow:hidden;border-top:1px solid #121212;margin-top:120px;padding-top:32px}
.pithelo-finale *{box-sizing:border-box;margin:0;padding:0}
.pithelo-finale .pithelo-wrap{max-width:1200px;margin:0 auto;padding:0 24px}
.pithelo-finale .cols{display:flex;flex-wrap:wrap;gap:24px 48px;font-size:16px}
.pithelo-finale .big{pointer-events:none;font-weight:850;font-size:clamp(96px,22vw,320px);letter-spacing:-.06em;line-height:.78;margin:48px 0 -.12em -.04em;white-space:nowrap}
</style><footer class="finale pithelo-finale"><div class="pithelo-wrap"><div class="cols"><a href="/daily5">Daily five</a><a href="/fairshare/privacy">Privacy</a></div><div class="big" aria-hidden="true">pithelo<i>.</i></div></div></footer>`;

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".png": "image/png", ".svg": "image/svg+xml" };
function asset(path) {
  for (const c of path.endsWith("/") ? [path + "index.html"] : [path, path + ".html"]) {
    const f = join(DIST, normalize(c));
    if (f.startsWith(DIST) && existsSync(f) && statSync(f).isFile()) return f;
  }
  return null;
}
const shell = (html) =>
  html
    .replace('<base href="/">', '<base href="/fairshare/">')
    .replace(/<body([^>]*)>/i, (_m, a) => `<body${a} data-pithelo-embed>${BAR}`)
    .replace("</body>", `${FINALE}</body>`);

if (!existsSync(join(DIST, "index.html"))) {
  console.error(`missing build at ${DIST}; run npm run build:pages`);
  process.exit(1);
}
const server = createServer((req, res) => {
  const path = new URL(req.url ?? "/", "http://x").pathname;
  // pithelo serves its own Commissioner copy for the injected bar and footer.
  if (path.startsWith("/fonts/family-commissioner")) {
    res.writeHead(200, { "Content-Type": "font/woff2" });
    return res.end(readFileSync(join(DIST, "fonts/Commissioner.woff2")));
  }
  if (!path.startsWith("/fairshare/")) {
    res.writeHead(404);
    return res.end();
  }
  const sub = path.slice("/fairshare".length);
  if (sub === "/privacy/" || sub === "/privacy.html") {
    res.writeHead(308, { Location: "/fairshare/privacy" });
    return res.end();
  }
  const file = asset(sub) ?? join(DIST, "index.html");
  const type = TYPES[extname(file)] ?? "application/octet-stream";
  const body = readFileSync(file);
  res.writeHead(200, { "Content-Type": type });
  res.end(type.startsWith("text/html") ? shell(body.toString("utf8")) : body);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;

const INIT = `window.__cls = 0;
new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; })
  .observe({ type: "layout-shift", buffered: true });`;
const delay = (route, ms) => new Promise((r) => setTimeout(r, ms)).then(() => route.continue());
const MODES = {
  normal: async () => {},
  "slow-js": async (pg) => pg.route(/\.js(\?|$)/, (r) => delay(r, 800)),
  "slow-css": async (pg) => pg.route(/\.css(\?|$)/, (r) => delay(r, 800)),
  "slow-fonts": async (pg) => pg.route(/\.woff2?(\?|$)/, (r) => delay(r, 1500)),
  "cpu4x+slow-js": async (pg) => {
    const c = await pg.context().newCDPSession(pg);
    await c.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await pg.route(/\.js(\?|$)/, (r) => delay(r, 400));
  },
};

const launch = existsSync("/usr/bin/google-chrome") ? { executablePath: "/usr/bin/google-chrome" } : {};
const browser = await chromium.launch(launch);
const results = [];
let failed = 0;
try {
  for (const [vp, size] of [["desktop", { width: 1440, height: 900 }], ["mobile", { width: 390, height: 844 }]]) {
    for (const path of ["/fairshare/privacy", "/fairshare/"]) {
      for (const [mode, setup] of Object.entries(MODES)) {
        let cls = 0;
        for (let run = 0; run < RUNS; run++) {
          const ctx = await browser.newContext({ viewport: size, isMobile: vp === "mobile", serviceWorkers: "block" });
          await ctx.addInitScript(INIT);
          const pg = await ctx.newPage();
          await setup(pg);
          await pg.goto(base + path, { waitUntil: "load" });
          await pg.waitForTimeout(2500);
          cls = Math.max(cls, +(await pg.evaluate(() => window.__cls)).toFixed(4));
          await ctx.close();
        }
        const gated = path === "/fairshare/privacy";
        const pass = cls < BUDGET;
        if (gated && !pass) failed++;
        results.push({ viewport: vp, path, mode, cls_max: cls, gated, pass });
        console.log(`${gated ? (pass ? "PASS" : "FAIL") : "INFO"} ${vp.padEnd(8)} ${path.padEnd(20)} ${mode.padEnd(15)} CLS ${cls}`);
      }
    }
  }
} finally {
  await browser.close();
  server.close();
}
const worst = (gated) => Math.max(...results.filter((r) => r.gated === gated).map((r) => r.cls_max));
if (OUT) writeFileSync(OUT, JSON.stringify({ dist: DIST, budget: BUDGET, runs_per_case: RUNS, privacy_worst_cls: worst(true), home_worst_cls: worst(false), failed, results }, null, 2));
console.log(`${failed ? "FAIL" : "PASS"} CLS budget < ${BUDGET} on /fairshare/privacy: worst ${worst(true)} (/fairshare/ worst ${worst(false)}, informational)`);
process.exit(failed ? 1 : 0);
