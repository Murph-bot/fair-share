---
description: Run the Fair Share gate across Python, Pages worker, web and mobile
allowed-tools: Bash(python3 -m *), Bash(npm run typecheck:pages), Bash(npm test*), Bash(cd web*), Bash(cd mobile*), Bash(npx vitest *), Bash(npx tsc *)
---
Run the same checks as CI, in order, and stop at the first failure: `python3 -m ruff check .`, `python3 -m pytest`, `npm run typecheck:pages`, `cd web && npm test`, `cd mobile && npx vitest run`, `cd mobile && npx tsc --noEmit`. Do not deploy a bare `vite build` output; use `npm run build:pages`.
