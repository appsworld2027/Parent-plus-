#!/bin/bash
# usage: _run.sh <module.mjs> [role] [size]
curl -s --max-time ${T:-600} "http://127.0.0.1:${PORT:-7964}/run?file=/tmp/claude-0/s/934626150196/scratchpad/r3/wt-Q54/testing/2026-12-07/Q54-r3-attendance/scripts/$1&role=${2:-coach}&size=${3:-390x844}"
