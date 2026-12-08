#!/bin/bash
# usage: run.sh <module.mjs> [role] [size]  (output also appended to logs/<module>.log)
D=/tmp/claude-0/s/934626150196/scratchpad/r3/wt-Q55/testing/2026-12-07/Q55-r3-coachcore
curl -s --max-time ${T:-600} "http://127.0.0.1:${PORT:-7968}/run?file=$D/scripts/$1&role=${2:-coach}&size=${3:-390x844}" | tee -a $D/logs/${1%.mjs}.log
