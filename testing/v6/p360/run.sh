#!/usr/bin/env bash
# P360: runs probes against a checkout whose web build is served by serve.mjs. Fictional data, answers from fixtures, no network.
#   P360_OUT=<folder> testing/v6/p360/run.sh <checkout> <port> <probe, for example review-ai> [more playwright arguments]
set -uo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); TREE=$(cd "$1" && pwd); export PORT=$2 PROBE=$3 P360_OUT; shift 3; mkdir -p "$P360_OUT" "$TREE/testing/v6/p360"; cp "$HERE"/*.ts "$HERE"/*.mts "$TREE/testing/v6/p360/"; : > "$P360_OUT/$PROBE.txt"; : > "$P360_OUT/$PROBE.pictures"
curl -sf -o /dev/null "http://127.0.0.1:$PORT/" || { echo "$PROBE: nothing is served on $PORT, not run"; exit 2; }
cd "$TREE" && npx playwright test -c testing/v6/p360/playwright.config.mts "/$PROBE.screen" --trace off "$@" > "$P360_OUT/$PROBE.log" 2>&1
echo "$PROBE: $(grep -c '^PASS' "$P360_OUT/$PROBE.txt") pass, $(grep -c '^FAIL' "$P360_OUT/$PROBE.txt") fail; $(grep -E '^ +[0-9]+ (passed|failed|flaky)' "$P360_OUT/$PROBE.log" | tr -s ' ' | tr '\n' ' ')"; grep '^FAIL' "$P360_OUT/$PROBE.txt" | cut -c1-400
