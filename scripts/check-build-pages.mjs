#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const deploy = pkg.scripts?.deploy || '';
const errors = [];
if (!deploy.includes('build:pages') || !deploy.includes('web/dist/_worker.js')) {
  errors.push(
    `package.json scripts.deploy must run build:pages and test web/dist/_worker.js (got: ${deploy})`,
  );
}

const wfDir = path.join(root, '.github', 'workflows');
const workflows = fs.existsSync(wfDir)
  ? fs.readdirSync(wfDir).filter((name) => /\.ya?ml$/.test(name))
  : [];
const ciRunsCheck = workflows.some((name) =>
  /^\s*- run: bash scripts\/check\.sh$/m.test(fs.readFileSync(path.join(wfDir, name), 'utf8')),
);
const checkPath = path.join(root, 'scripts', 'check.sh');
const check = fs.existsSync(checkPath) ? fs.readFileSync(checkPath, 'utf8') : '';
if (!ciRunsCheck) errors.push('CI must run `bash scripts/check.sh`');
if (!/^[^#\n]*npm run build:pages/m.test(check) || !/^[^#\n]*test -f web\/dist\/_worker\.js/m.test(check)) {
  errors.push(
    'scripts/check.sh must run `npm run build:pages` and `test -f web/dist/_worker.js` for the Pages artifact',
  );
}

if (errors.length) {
  console.error(
    'check-build-pages: use npm run build:pages (emits web/dist/_worker.js), not a bare vite build / npm run build:',
  );
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}
console.log('check-build-pages: ok');
