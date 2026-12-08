#!/bin/bash
# usage: run.sh module role [size] ; runs in background-safe way, prints output
cd /tmp/claude-0/s/934626150196/scratchpad/r3/wt-Q57/testing/2026-12-07/Q57-r3-fees
O=logs/$1.out; rm -f $O; (curl -s -m 1500 "http://127.0.0.1:7958/run?role=${2:-coach}&size=${3:-390x844}&tz=${TZV:-}&file=$PWD/scripts/$1.mjs" > $O 2>&1; echo "[end]" >> $O) &
timeout ${T:-110} bash -c "until grep -q '\[end\]' $O 2>/dev/null; do sleep 2; done"; cat $O
