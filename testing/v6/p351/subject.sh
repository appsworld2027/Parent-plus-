#!/usr/bin/env bash
# P351: the walks of section 12, lines 1 to 9, for one subject on the running local services: subject.sh <subject> <folder outside the repository>
cd "$(dirname "$0")/../../.." || exit 1; rm -rf "$2"; mkdir -p "$2/shots"
SUB=$1 A3_OUT=$2 P351_OUT=$2 PLAYWRIGHT_BASE_URL=http://127.0.0.1:18092 WORKERS=${WORKERS:-3} LONG=100 timeout 330 npx playwright test -c testing/v6/p351/playwright.config.mts accept voice walk2 walk3 --trace off --reporter=line > "$2/run.log" 2>&1
echo "$1: $(grep -E "^ +[0-9]+ (passed|failed)" "$2/run.log" | paste -sd' ') checks $(cat "$2"/{accept,voice,walk2,walk3}.txt | grep -c ^PASS) pass"; grep -E "^ +[0-9]+\)|Error:" "$2/run.log" | sort -u | cut -c1-170; grep -h ^FAIL "$2"/*.txt | cut -c1-420
