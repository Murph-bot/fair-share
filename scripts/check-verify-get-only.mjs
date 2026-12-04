#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, 'scripts/verify-app.mjs');
const src = fs.readFileSync(file, 'utf8');
if (/method:\s*['"]POST['"]/.test(src)) {
  console.error(
    'check-verify-get-only: verify harness is GET-only; do not POST write routes (scripts/verify-app.mjs).',
  );
  process.exit(1);
}
console.log('check-verify-get-only: ok');
