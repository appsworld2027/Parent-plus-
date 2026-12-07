#!/bin/bash
cd /tmp/claude-0/s/934626150196/scratchpad/r3/wt-Q57/testing/2026-12-07/Q57-r3-fees
for p in /proc/[0-9]*; do exec 2>/dev/null; if tr '\0' ' ' < $p/environ 2>/dev/null | grep -q "PORT=7958" && tr '\0' ' ' < $p/cmdline 2>/dev/null | grep -q "scripts/driver.mjs"; then kill ${p#/proc/}; fi; done
sleep 1; (PORT=${1:-7958} nohup node scripts/driver.mjs > logs/driver2.out 2>&1 &); sleep 2; cat logs/driver2.out
