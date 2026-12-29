#!/usr/bin/env bash
# P363: the short round before a merge that changes names and records only: names.sh <commit> <work folder with app and node_modules, as last.sh makes it>. Names, sorting, harm, Voice, the 15 places, the hidden page. About 8 minutes; fictional data, nothing hosted.
set -uo pipefail
cd "$(dirname "$0")/../../.."; S=$(cd "$2" && pwd); APP=$S/app; O=$S/fin; export PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium; rm -rf "$O"; mkdir -p "$O"
git -C "$APP" checkout -q -f --detach "$1" && [ "$(git -C "$APP" rev-parse HEAD)" = "$(git rev-parse "$1^{commit}")" ] || { echo "not on $1"; exit 1; }; cmp -s package-lock.json "$APP/package-lock.json" || { echo "other packages"; exit 1; }
pgrep -f "$S/stack/serve.mjs" >/dev/null && testing/v6/w7/stack/up.sh down "$S/stack" >/dev/null 2>&1; docker rm -f w7auth w7rest >/dev/null 2>&1; rm -rf "$S/stack"
testing/v6/w7/stack/up.sh "$APP" "$S/stack" '202612281060|202612281900' > "$S/up.log" 2>&1 & UP=$!
P351_OUT=$O testing/v6/p351/run.sh "$APP" sorting safety memory voicewords
mkdir -p "$APP/testing/v6/p361" "$APP/testing/results/2026-12-28/Q361-v66-privacy/evidence"; cp -r testing/v6/p361/. "$APP/testing/v6/p361/"
(cd "$APP"; for p in d-ai d-ai2 d-ai3; do npx vitest run -c testing/v6/p361/vitest.config.mts "testing/v6/p361/$p.probe.ts" > "$O/$p.log" 2>&1; echo "p361 $p: $(sed 's/\x1b\[[0-9;]*m//g' "$O/$p.log" | grep -E '^ *Tests')"; done)
wait $UP; curl -sf -o /dev/null 127.0.0.1:18092 || { echo "the services are not there"; exit 1; }
walk() { local d=$O/$1; mkdir -p "$d/shots"; A3_OUT=$d P351_OUT=$d PLAYWRIGHT_BASE_URL=http://127.0.0.1:18092 npx playwright test -c testing/v6/p351/playwright.config.mts "/$1.screen" --workers=2 --trace off --reporter=line > "$d/run.log" 2>&1; echo "$1: $(grep -E '^ +[0-9]+ (passed|failed|flaky)' "$d/run.log" | paste -sd' '), $(grep -c ^PASS "$d/$1.txt") PASS, $(grep -c ^FAIL "$d/$1.txt") FAIL"; grep ^FAIL "$d/$1.txt" | cut -c1-300; }
(for x in spoken leaves hosted; do walk $x; done) & (cd "$APP"; env -u CI V6_PORT=18090 PLAYWRIGHT_BASE_URL=http://127.0.0.1:18090 npx playwright test -c playwright.v6.config.ts hidden-page --trace off --reporter=list --workers=2 > "$O/hidden.log" 2>&1; echo "hidden-page: $(grep -E '^ +[0-9]+ (passed|failed)' "$O/hidden.log" | paste -sd' ')")
for s in gymnastics drawing phonetics football; do WORKERS=2 testing/v6/p351/subject.sh $s "$O/$s"; done; wait; echo END
