#!/usr/bin/env bash
# Installs the versioned pre-push hook (scripts/hooks/pre-push) into this repo's common .git/hooks, so every worktree of
# the checkout uses it. Run from any checkout or worktree: bash scripts/hooks/install-pre-push.sh
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"
if [[ -n "$(git config --get core.hooksPath || true)" ]]; then
  echo "core.hooksPath is set ($(git config --get core.hooksPath)): git would ignore .git/hooks. Not installed."
  exit 1
fi
HOOKS="$(cd "$ROOT" && cd "$(git rev-parse --git-common-dir)" && pwd)/hooks"
mkdir -p "$HOOKS"
if [[ -f "$HOOKS/pre-push" ]] && ! cmp -s "$ROOT/scripts/hooks/pre-push" "$HOOKS/pre-push"; then
  cp "$HOOKS/pre-push" "$HOOKS/pre-push.bak-$(date -u +%Y%m%dT%H%M%SZ)"
fi
cp "$ROOT/scripts/hooks/pre-push" "$HOOKS/pre-push"
chmod +x "$HOOKS/pre-push"
grep -q 'npm test' "$HOOKS/pre-push" || { echo "installed hook lacks the npm test step"; exit 1; }
echo "installed $HOOKS/pre-push ($(shasum "$HOOKS/pre-push" | cut -c1-12))"
