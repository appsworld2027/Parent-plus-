#!/usr/bin/env bash
# P351: runs a probe of this folder against any checkout of the app. Fictional data, a disposable database in memory, no network.
#   testing/v6/p351/run.sh <checkout with node_modules> <probe name without .probe.ts> [more names]
set -uo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); TREE=$(cd "$1" && pwd); shift; export TREE P351_OUT=${P351_OUT:-/tmp/p351}; mkdir -p "$P351_OUT"
cd "$TREE" && for p in "$@"; do (: > "$P351_OUT/$p.txt"; npx vitest run -c "$HERE/vitest.probe.mts" "$HERE/$p.probe.ts" > "$P351_OUT/$p.log" 2>&1; echo "$p: $(grep -c '^PASS' "$P351_OUT/$p.txt") pass, $(grep -c '^FAIL' "$P351_OUT/$p.txt") fail, vitest $(grep -E '^ *Tests' "$P351_OUT/$p.log" | sed 's/\x1b\[[0-9;]*m//g')") & done; wait
