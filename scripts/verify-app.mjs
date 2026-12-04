#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertIdsMatch, readFeatureDoc } from './lib-feature-ids.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.VERIFY_APP_PORT || 8788);
const BASE = `http://127.0.0.1:${PORT}`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const kill = (child) => {
  if (!child?.pid) return;
  try {
    process.kill(-child.pid, 'SIGTERM');
  } catch {}
};

async function waitFor(url, tries = 90) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(2000) });
      if (r.status < 500) return;
    } catch {}
    await sleep(1000);
  }
  throw new Error(`timeout waiting for ${url}`);
}

async function get(path) {
  const res = await fetch(BASE + path, {
    method: 'GET',
    redirect: 'manual',
    signal: AbortSignal.timeout(15000),
  });
  const body = await res.text();
  return { status: res.status, type: res.headers.get('content-type') || '', body };
}

function expect(res, status, markers = []) {
  if (res.status !== status) throw new Error(`status ${res.status}, want ${status}`);
  for (const m of markers) {
    if (!res.body.includes(m)) throw new Error(`missing ${JSON.stringify(m)}`);
  }
}

const workerPath = join(ROOT, 'web/dist/_worker.js');

const features = [
  [
    'home',
    async () => {
      const res = await get('/');
      expect(res, 200, ['<base href="/">']);
      if (!/Fair Share|FairShare/i.test(res.body)) throw new Error('missing Fair Share shell');
    },
  ],
  [
    'privacy',
    async () => {
      const res = await get('/privacy');
      if (res.status !== 200 && res.status !== 304) throw new Error(`status ${res.status}`);
    },
  ],
  [
    'missing-trip',
    async () => {
      const res = await get('/t/00000000000000000000000000000000');
      if (res.status >= 500) throw new Error(`status ${res.status}`);
    },
  ],
  [
    'unknown-page',
    async () => {
      const res = await get('/no-such-fairshare-page');
      if (res.status !== 200 && res.status !== 404) throw new Error(`status ${res.status}`);
    },
  ],
  [
    'worker',
    async () => {
      if (!existsSync(workerPath)) throw new Error('web/dist/_worker.js missing after build:pages');
    },
  ],
];

const src = readFileSync(join(ROOT, 'scripts/verify-app.mjs'), 'utf8');
if (/method:\s*['"]POST['"]/.test(src)) {
  console.error('FAIL verify-harness must not POST write routes');
  process.exit(1);
}

const docIds = readFeatureDoc(join(ROOT, 'docs/FEATURES.md'));
try {
  assertIdsMatch(
    docIds,
    features.map(([id]) => id),
  );
  console.log(`feature-map check: ${docIds.length} ids in sync`);
} catch (err) {
  console.error(`FAIL feature-map ${err.message}`);
  process.exit(1);
}

async function main() {
const build = spawnSync('npm', ['run', 'build:pages'], { cwd: ROOT, stdio: 'inherit' });
if (build.status) process.exit(build.status ?? 1);

spawnSync('pkill', ['-f', `wrangler pages dev.*${PORT}|pages dev web/dist.*${PORT}`], {
  stdio: 'ignore',
});
const dev = spawn(
  'npx',
  [
    'wrangler',
    'pages',
    'dev',
    'web/dist',
    '--port',
    String(PORT),
    '--ip',
    '127.0.0.1',
    '--show-interactive-dev-session',
    'false',
  ],
  { cwd: ROOT, detached: true, stdio: 'inherit', env: { ...process.env, CI: '1' } },
);

let failed = 0;
try {
  await waitFor(BASE + '/');
  for (const [id, run] of features) {
    try {
      await run();
      console.log(`PASS ${id}`);
    } catch (err) {
      failed++;
      console.log(`FAIL ${id} ${err.message}`);
    }
  }
} catch (err) {
  failed++;
  console.log(`FAIL start ${err.message}`);
} finally {
  kill(dev);
}

console.log(`${features.length - failed} passed, ${failed} failed (${BASE})`);
process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
