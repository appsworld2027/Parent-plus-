#!/bin/bash
# usage: run.sh <jobfile.mjs>  -> copies job to queue and waits for its output
F=/home/claude/qa-q35/testing/2026-12-06/Q18-R2-B1; n=$(basename $1 .mjs)
rm -f $F/logs/$n.out.json; cp $1 $F/scripts/queue/$n.mjs
for i in $(seq 1 ${2:-600}); do [ -f $F/logs/$n.out.json ] && { cat $F/logs/$n.out.json | head -c ${3:-6000}; exit 0; }; sleep 1; done; echo TIMEOUT
