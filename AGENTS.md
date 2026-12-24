# Fair Share

Web/PWA on Cloudflare Pages (`fair-share-trips`), Expo mobile, shared `packages/domain`, Python CLI.
`pithelo.com/fairshare` is a proxy in Murph-bot/pithelo; keep `web/index.html` `<base href="/">`
exact and use relative client URLs (`api/trips`, not `/api/trips`). `web/tests/paths.test.ts`
fails on root-absolute ones.

## Policy

- No accounts, ads, analytics, or monetization. Link-authorized trips.
- Photos are an independent Moments gallery, never attached to expenses. JPEG only; originals
  stay full resolution. Do not change `pin.ts` session logic unless asked.
- Secrets: Pages `PHOTO_PIN_PEPPER`, `CRON_SECRET`; local `.dev.vars`.
- Never deploy a bare `vite build` / `npm run build` output. Use `npm run deploy` (`build:pages`
  plus a `_worker.js` check). CI also runs `typecheck:pages` and `build:pages`. `npm run dev`
  must not pass `--d1/--r2/--kv` (those flags empty the bindings).
- Mobile: read the Expo docs for the version in `mobile/package.json` before adding APIs.

## Commands

- `bash scripts/check.sh` before a PR. CI runs the same script.
- Use the `verify` skill after a web or Pages change. It sends GET requests only.
- Web: `cd web && npm test`. Pages: `npm run typecheck:pages`. Mobile: `npx vitest run` and
  `npx tsc --noEmit` in `mobile/`.
- Python: `python3 -m pytest` and `python3 -m ruff check .`.

## Rule table

| Rule | Enforced by |
| --- | --- |
| Do not use the pre-rename site name in docs or agent text, except allowlisted live-config or history lines in `scripts/old-site-name-allow.txt`. Use pithelo. | `node scripts/check-old-site-name.mjs` (`npm run check:guards`) |
| No production deploy commands in GitHub Actions. Deploy stays manual. | `node scripts/check-no-ci-deploy.mjs` (`npm run check:guards`) |
| Pages artifacts come from `npm run build:pages` (emits `web/dist/_worker.js`), not a bare `vite build` / `npm run build`. | `node scripts/check-build-pages.mjs` (`npm run check:guards`) |
| Client URLs stay relative (`api/trips`, not `/api/trips`); `<base href="/">` stays exact. | `web/tests/paths.test.ts` |
| The verify harness must not set `method: POST`. | `node scripts/check-verify-get-only.mjs` (`npm run check:guards`) |

