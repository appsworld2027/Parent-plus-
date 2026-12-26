#!/usr/bin/env bash
# P324: npm run check, its parts side by side: check.sh <log folder>. Every part's exit code is printed.
cd "$(dirname "$0")/../../.."; mkdir -p "$1"; D=$1
part() { local n=$1; shift; "$@" > "$D/$n.log" 2>&1; echo "$n exit $? | $(sed 's/\x1b\[[0-9;]*m//g' "$D/$n.log" | grep -E 'Tests |Test Files |error TS|problems|OK' | tail -2 | tr '\n' ' ' | cut -c1-200)"; }
(part types npm run -s typecheck; for c in docs scenarios qa v4-register v4plus-register v6 library; do part "$c" npm run -s "check:$c"; done) &
for i in 1 2 3; do part "unit$i" npx vitest run --shard=$i/3 & done # one file at a time in each, as the config wants
wait; part component npm run -s test:component; echo all done
