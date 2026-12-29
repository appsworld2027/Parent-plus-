#!/usr/bin/env bash
# P363: the whole round on one commit, in one go: last.sh <commit> <work folder outside the repository> <lane folder> <round letter of rows.py>
# Services and build, rules and database, four subjects, bar, races, and the probes of P361. Fictional data; nothing hosted is contacted. About 20 minutes; only failures and totals are printed.
set -uo pipefail
cd "$(dirname "$0")/../../.."; HERE=$PWD; SHA=$1; mkdir -p "$2"; S=$(cd "$2" && pwd); LANE=$3; ROUND=$4; APP=$S/app; M=r; export PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium
docker info >/dev/null 2>&1 || { nohup dockerd > "$S/dockerd.log" 2>&1 & sleep 8; }
for x in "supabase/gotrue@sha256:1f378d415f670d59c7c2e52e244da6f0d486321998c6a6485e109efaeaba51ac public.ecr.aws/supabase/gotrue:v2.180.0" "postgrest/postgrest@sha256:0a46780309a604cdc8b56c776c6e5e15788ce58174d709e40459ab5a2d44d228 public.ecr.aws/supabase/postgrest:v13.0.7"; do set -- $x; docker image inspect "$2" >/dev/null 2>&1 || { docker pull -q "$1" >/dev/null && docker tag "$1" "$2"; } || { echo "no image $2"; exit 1; }; done
[ -d "$APP" ] || { git worktree add -q --detach "$APP" "$SHA" && cp -al node_modules "$APP/node_modules"; }
git -C "$APP" checkout -q -f --detach "$SHA" || exit 1; [ "$(git -C "$APP" rev-parse HEAD)" = "$(git rev-parse "$SHA^{commit}")" ] || { echo "not on $SHA"; exit 1; }; cmp -s package-lock.json "$APP/package-lock.json" || { echo "other packages than installed: npm ci first"; exit 1; }
P351_OUT=$S/pr testing/v6/p351/run.sh "$APP" db back memory sorting safety; grep -h ^FAIL "$S"/pr/{db,back,memory,sorting,safety}.txt | cut -c1-300
# Numbers of processes from before a restart of the machine belong to somebody else now: stop only what answers.
[ -d "$S/stack/run" ] && pgrep -f "$S/stack/serve.mjs" >/dev/null && testing/v6/w7/stack/up.sh down "$S/stack" >/dev/null 2>&1; docker rm -f w7auth w7rest >/dev/null 2>&1; rm -rf "$S/stack"
testing/v6/w7/stack/up.sh "$APP" "$S/stack" '202612281060|202612281900' > "$S/up.log" 2>&1; tail -4 "$S/up.log" | paste -sd' ' | cut -c1-200; curl -sf -o /dev/null 127.0.0.1:18092 || { echo "the services are not there: $S/up.log"; exit 1; }
psql -h /tmp -p 55432 -U postgres -qAtc "alter system set jit=off" -c "select pg_reload_conf()" >/dev/null
for s in gymnastics drawing phonetics football; do testing/v6/p351/subject.sh $s "$S/$M-$s"; done
for x in "kept 18092" "hosted 18092" "train 18092" "leaves 18092" "missed 18092" "spoken 18092" "bar 18090"; do set -- $x; rm -rf "$S/$M-$1"; mkdir -p "$S/$M-$1"; TREE=$APP A3_OUT=$S/$M-$1 P351_OUT=$S/$M-$1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:$2 npx playwright test -c testing/v6/p351/playwright.config.mts $1 --trace off --reporter=line > "$S/$M-$1/run.log" 2>&1; echo "$1 $(grep -E '^ +[0-9]+ (passed|failed)' "$S/$M-$1/run.log" | paste -sd' ') $(grep -c ^PASS "$S/$M-$1/$1.txt") checks"; grep ^FAIL "$S/$M-$1/$1.txt" | cut -c1-400; done
testing/v6/p351/race.sh "$APP" 55499 > "$S/$M-race.txt" 2>&1; grep -E '^(PASS|FAIL)' "$S/$M-race.txt" | cut -c1-200
# P361: privacy, on the same build and in the database; their files are put over the checkout, what they write stays there
rm -rf "$APP/testing/v6/p361" "$APP/testing/results/2026-12-28/Q361-v66-privacy/evidence"; mkdir -p "$APP/testing/results/2026-12-28/Q361-v66-privacy/evidence"; cp -r testing/v6/p361 "$APP/testing/v6/"
(cd "$APP" && PLAYWRIGHT_BASE_URL=http://127.0.0.1:18090 npx playwright test -c testing/v6/p361/app.config.ts --grep-invert A12 --trace off > "$S/p361-app.log" 2>&1; for p in bc pictures said d-ai d-ai2 d-ai3 retest; do npx vitest run -c testing/v6/p361/vitest.config.mts "testing/v6/p361/$p.probe.ts" > "$S/p361-$p.log" 2>&1; echo "p361 $p: $(sed 's/\x1b\[[0-9;]*m//g' "$S/p361-$p.log" | grep -E '^ *Tests')"; done)
# A12, two tabs: only on a build whose sign-in is shared over tabs, as on the preview
(EXPO_PUBLIC_WEB_PERSIST_SESSION=on setsid testing/v6/p351/server.sh "$APP" 18361 > "$S/shared.log" 2>&1 & echo $! > "$S/shared.pid"); for _ in $(seq 60); do curl -sf -m 100 -o /dev/null 127.0.0.1:18361 && break; sleep 2; done
(cd "$APP" && PLAYWRIGHT_BASE_URL=http://127.0.0.1:18361 npx playwright test -c testing/v6/p361/app.config.ts tabs --workers=1 --timeout=90000 --trace off > "$S/p361-tabs.log" 2>&1); kill -- -"$(cat "$S/shared.pid")" 2>/dev/null
echo "p361 tabs: $(sed 's/\x1b\[[0-9;]*[mAK]//g' "$S/p361-tabs.log" | grep -E '^ +[0-9]+ (passed|failed|flaky)' | paste -sd' ')"; echo "p361 app: $(sed 's/\x1b\[[0-9;]*[mAK]//g' "$S/p361-app.log" | grep -E '^ +[0-9]+ (passed|failed|flaky)' | paste -sd' ')"; cd "$APP" && ls testing/results/2026-12-28/Q361-v66-privacy/evidence 2>/dev/null | paste -sd' '; grep -hE "^(FAIL|BAD)" testing/results/2026-12-28/Q361-v66-privacy/evidence/*.txt 2>/dev/null | cut -c1-260; cd "$HERE"
[ "$ROUND" = - ] || { python3 testing/v6/p351/collect.py "$S" $M "$S/pr" "$LANE" && python3 testing/v6/p351/rows.py "$ROUND" "${SHA:0:9}"; }
echo "E07 names Z.oya, broken by a point on purpose: a limit P361 stated"; echo END
