# Fair Share

Web/PWA on Cloudflare Pages (`fair-share-trips`), Expo mobile, shared `packages/domain`, Python CLI.
`pithelo.com/fairshare` is a proxy in Murph-bot/pithelo; keep `web/index.html` `<base href="/">`
exact and use relative client URLs (`api/trips`, not `/api/trips`). `web/tests/paths.test.ts`
fails on root-absolute ones.

- No accounts, ads, analytics, or monetization. Link-authorized trips.
- Photos are an independent Moments gallery, never attached to expenses. JPEG only; originals
  stay full resolution. Do not change `pin.ts` session logic unless asked.
- Never deploy a bare `vite build` / `npm run build` output. Use `npm run deploy` (`build:pages`
  plus a `_worker.js` check). `npm run dev` must not pass `--d1/--r2/--kv`.
- Secrets: Pages `PHOTO_PIN_PEPPER`, `CRON_SECRET`; local `.dev.vars`.
