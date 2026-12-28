#!/usr/bin/env bash
# P342, section 12 line 13: the whole suite of the repository, four parts side by side, with the files of V6.6 under every database (testing/v6/p342/pglite-with-v66.ts). testing/v6/p342/with-v66.sh <folder for the logs>
set -uo pipefail
cd "$(dirname "$0")/../../.."; OUT=$1; mkdir -p "$OUT"; rm -f "$OUT"/how.*
for i in 1 2 3 4; do V66_LOG="$OUT/how.$i" npx vitest run -c testing/v6/p342/vitest.with-v66.mts --shard=$i/4 > "$OUT/part.$i.log" 2>&1 & done; wait
grep -hE "^ +(Test Files|Tests) " "$OUT"/part.*.log; echo "databases:"; cat "$OUT"/how.* | sort | uniq -c | sort -rn; echo "failed:"; grep -hE "^ FAIL " "$OUT"/part.*.log | sort -u
