---
name: verify
description: Start Fair Share locally and check every page the way a visitor would reach it. Use after any change to the web app, the Pages worker, routes or copy, and before opening a PR.
---

# Verify Fair Share

Run `npm run verify:app`. It builds and starts the app on port 8788, sends GET requests only, and prints `PASS <id>` or `FAIL <id> <reason>` for each feature in `docs/FEATURES.md`.

- Never create trips on the live site. To test creating or editing one, use `npm run dev` and the local database.
- A new page needs a row in `docs/FEATURES.md` and a probe in `scripts/verify-app.mjs`.
- The probes don't open a browser and don't cover trips, photos or the phone app. For those, use the app yourself, take a screenshot, and say in your report what you didn't check.
