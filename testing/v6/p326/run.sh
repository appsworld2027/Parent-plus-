#!/usr/bin/env bash
# P326: one probe file: run.sh <port> <file> <out folder> [test name pattern] [workers]. LANE=p321 or p324 runs a probe of that lane.
cd "$(dirname "$0")/../../.."; mkdir -p "$3/shots"; L=${LANE:-p326}; A3_OUT=$3 P321_OUT=$3 P324_OUT=$3 P326_OUT=$3 PLAYWRIGHT_BASE_URL=http://127.0.0.1:$1 WORKERS=${5:-2} timeout 280 npx playwright test -c testing/v6/$L/playwright.config.ts "$2" -g "${4:-.}" --trace off --reporter=line 2>&1 | grep -E "passed|failed|skipped|Error:|^ +[0-9]+\)" | cut -c1-260
