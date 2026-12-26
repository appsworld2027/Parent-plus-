#!/usr/bin/env bash
# P324: runs one probe file in parts at the same time: run.sh <port> <file> <out folder> [test name pattern] [workers]
cd "$(dirname "$0")/../../.."; mkdir -p "$3/shots"; A3_OUT=$3 P324_OUT=$3 PLAYWRIGHT_BASE_URL=http://127.0.0.1:$1 WORKERS=${5:-4} timeout 110 npx playwright test -c testing/v6/p324/playwright.config.ts "$2" -g "${4:-.}" --trace off --reporter=line 2>&1 | grep -E "passed|failed|Error:|^ +[0-9]+\)" | cut -c1-260
