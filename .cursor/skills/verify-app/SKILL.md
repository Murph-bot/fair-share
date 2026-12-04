# verify:app

Run `npm run verify:app` from the repo root.

It builds and starts the app locally, issues GET-only probes, prints `PASS`/`FAIL` plus the feature id, and exits non-zero on failure.

The machine-checked feature map is `docs/FEATURES.md`. Every id there must have a probe, and every probe must have an id.
