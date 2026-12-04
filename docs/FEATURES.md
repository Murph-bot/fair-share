# Fair Share feature map

What a visitor can do on Fair Share and how to confirm each piece over HTTP.
Verify with `npm run verify:app`. The script prints `PASS <id>` or `FAIL <id> <reason>`
and exits 1 if any fail. Feature ids in backticks below match the probes.

**Safety rule:** verification only issues GET requests. Never POST `api/trips` or
other write routes, and never deploy.

| Feature (id) | How a user reaches it | Expected result |
| --- | --- | --- |
| Home (`home`) | `/` | 200 HTML. `<base href="/">` is exact. Fair Share shell is present. |
| Privacy (`privacy`) | `/privacy` | 200 HTML app shell (client renders privacy copy). |
| Missing trip (`missing-trip`) | `/t/00000000000000000000000000000000` | GET only. Not a 5xx. |
| Unknown page (`unknown-page`) | `/no-such-fairshare-page` | 200 app shell (SPA fallback) or 404 HTML. |
| Worker (`worker`) | built `web/dist/_worker.js` | Present after `build:pages` (the same build verify:app runs). |
