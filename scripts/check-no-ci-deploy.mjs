#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const wf = path.join(root, '.github', 'workflows');
if (!fs.existsSync(wf)) process.exit(0);

const bad = [];
const re =
  /(?:^|[^\w-])(?:npm\s+run\s+deploy(?!:preview)|(?:npx\s+)?wrangler\s+(?:pages\s+)?deploy|\bcf\s+deploy(?!\s+-m\s+preview))(?:$|[^\w-])/gm;
for (const name of fs.readdirSync(wf)) {
  if (!/\.ya?ml$/.test(name)) continue;
  const rel = `.github/workflows/${name}`;
  const text = fs.readFileSync(path.join(wf, name), 'utf8');
  let m;
  re.lastIndex = 0;
  while ((m = re.exec(text))) {
    const line = text.slice(0, m.index).split('\n').length;
    bad.push(`${rel}:${line}: ${m[0].trim()}`);
  }
}
if (bad.length) {
  console.error(
    'check-no-ci-deploy: do not put production deploy commands in CI; deploy stays manual:',
  );
  for (const b of bad) console.error(`  ${b}`);
  process.exit(1);
}
console.log('check-no-ci-deploy: ok');
