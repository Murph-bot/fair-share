import { readFileSync } from 'node:fs';

const DENY = new Set();

export function featureIdsFromDocs(source) {
  const named = [...source.matchAll(/\(`([a-z][a-z0-9-]*)`\)/g)].map((m) => m[1]);
  const firstCol = [...source.matchAll(/^\| `([a-z][a-z0-9-]*)`/gm)].map((m) => m[1]);
  return [...new Set([...named, ...firstCol].filter((id) => !DENY.has(id)))].sort();
}

export function readFeatureDoc(path) {
  return featureIdsFromDocs(readFileSync(path, 'utf8'));
}

export function assertIdsMatch(docIds, probeIds) {
  const docs = new Set(docIds);
  const probes = new Set(probeIds);
  const onlyDoc = [...docs].filter((id) => !probes.has(id)).sort();
  const onlyProbe = [...probes].filter((id) => !docs.has(id)).sort();
  if (onlyDoc.length || onlyProbe.length) {
    const bits = [];
    if (onlyDoc.length) bits.push(`in FEATURES.md with no probe: ${onlyDoc.join(', ')}`);
    if (onlyProbe.length) bits.push(`probe with no FEATURES.md id: ${onlyProbe.join(', ')}`);
    throw new Error(bits.join('; '));
  }
}
