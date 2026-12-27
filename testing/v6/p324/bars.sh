#!/usr/bin/env bash
# P324: line 8, one subject after the other: bars.sh <out folder>
for s in drawing phonetics gymnastics football; do "$(dirname "$0")/run.sh" 18090 bars.probe "$1" "$s" 4; done; echo "all four done"
