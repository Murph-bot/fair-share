#!/usr/bin/env bash
cd "$(dirname "${BASH_SOURCE[0]}")/.." || exit 2

failed=()
step() {
  local name=$1
  shift
  echo "==> $name"
  "$@" || failed+=("$name")
}

for dir in . web mobile; do
  if [ ! -d "$dir/node_modules" ] || [ "$dir/package-lock.json" -nt "$dir/node_modules/.package-lock.json" ]; then
    echo "==> install $dir"
    npm --prefix "$dir" ci --no-audit --no-fund || exit 1
  fi
done

if [ ! -d .venv ] || [ pyproject.toml -nt .venv/.installed ]; then
  echo "==> install python"
  python3 -m venv .venv && .venv/bin/pip install -q -e ".[dev]" && touch .venv/.installed || exit 1
fi

step "guards" npm run check:guards
step "python lint" .venv/bin/ruff check src tests
step "python test" .venv/bin/pytest --cov=fairshare --cov-fail-under=80
step "web test" npm --prefix web test
step "pages typecheck" npm run typecheck:pages
step "build" npm run build:pages
step "pages worker built" test -f web/dist/_worker.js
step "mobile test" npm --prefix mobile test
step "mobile typecheck" npm --prefix mobile run typecheck

if [ "${#failed[@]}" -gt 0 ]; then
  printf 'FAILED: %s\n' "${failed[@]}"
  exit 1
fi
echo "All checks passed"
