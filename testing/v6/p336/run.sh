#!/usr/bin/env bash
# P330: one probe file: run.sh <port> <file> <out folder> [test name pattern] [workers]
cd "$(dirname "$0")/../../.."; mkdir -p "$3/shots"; A3_OUT=$3 P330_OUT=$3 PLAYWRIGHT_BASE_URL=http://127.0.0.1:$1 WORKERS=${5:-2} timeout ${TIME:-115} npx playwright test -c testing/v6/p336/playwright.config.ts "$2" -g "${4:-.}" --trace off --reporter=line 2>&1 | grep -E "passed|failed|skipped|Error:|^ +[0-9]+\)" | cut -c1-260
