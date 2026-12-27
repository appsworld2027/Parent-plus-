#!/usr/bin/env bash
# P339: run.sh <port> <probe> <out folder> [test name pattern] [workers]; WEB = the work folder of testing/v6/w7/stack/up.sh (parts.probe also wants real-old = 8297eec2a and real-next = another version)
cd "$(dirname "$0")/../../.."; mkdir -p "$3/shots"; A3_OUT=$3 P330_OUT=$3 PLAYWRIGHT_BASE_URL=http://127.0.0.1:$1 WORKERS=${5:-2} timeout ${TIME:-170} npx playwright test -c testing/v6/p339/playwright.config.ts "$2" -g "${4:-.}" --trace off --reporter=line 2>&1 | grep -E "passed|failed|skipped|Error:|^ +[0-9]+\) |^ok  |^BAD " | cut -c1-420
