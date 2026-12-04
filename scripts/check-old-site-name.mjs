#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_DIR = new Set([
  'node_modules',
  'dist',
  'build',
  'out',
  'coverage',
  'target',
  '.git',
  '.wrangler',
  '.cloudflare',
  '.ruff_cache',
  '__pycache__',
  'eval',
]);
const SKIP_FILE = new Set(['package-lock.json', 'old-site-name-allow.txt', 'check-old-site-name.mjs']);
const EXT = new Set([
  '.md',
  '.mdc',
  '.txt',
  '.toml',
  '.json',
  '.jsonc',
  '.yml',
  '.yaml',
  '.html',
  '.astro',
  '.ts',
  '.tsx',
  '.js',
  '.mjs',
  '.cjs',
  '.css',
]);
const needle = 'pith' + 'ry';
const RE = new RegExp(needle, 'i');

const allowPath = path.join(root, 'scripts/old-site-name-allow.txt');
const allow = new Set();
if (fs.existsSync(allowPath)) {
  for (const line of fs.readFileSync(allowPath, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    allow.add(t);
  }
}

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIR.has(entry.name)) continue;
    if (entry.isDirectory()) {
      if (entry.name.startsWith('.') && !['.github', '.cursor', '.claude'].includes(entry.name))
        continue;
      walk(path.join(dir, entry.name), acc);
      continue;
    }
    if (SKIP_FILE.has(entry.name)) continue;
    const ext = path.extname(entry.name);
    const name = entry.name;
    if (!EXT.has(ext) && name !== 'AGENTS.md' && name !== 'CLAUDE.md' && !name.endsWith('.example'))
      continue;
    acc.push(path.join(dir, name));
  }
  return acc;
}

const bad = [];
for (const file of walk(root)) {
  const rel = path.relative(root, file).split(path.sep).join('/');
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((text, i) => {
    if (!RE.test(text)) return;
    const n = i + 1;
    const keys = [`${rel}:${n}`, `${rel}:${text}`];
    if (keys.some((k) => allow.has(k))) return;
    bad.push(`${rel}:${n}: ${text.trim()}`);
  });
}

if (bad.length) {
  console.error(
    `check-old-site-name: use pithelo, not ${needle} (allowlist live-config/history lines in scripts/old-site-name-allow.txt as path:line or path:exact line text):`,
  );
  for (const b of bad) console.error(`  ${b}`);
  process.exit(1);
}
console.log('check-old-site-name: ok');
