#!/usr/bin/env bash
# P360: the whole round on one checkout: P360_OUT=<folder> round.sh <checkout> <port> <a|b> (two halves, to run side by side, two workers each)
cd "$(dirname "$0")"; export P360_OUT WORKERS=2; A="review-offline record-sizes record-store record-media share-ticks bars record-offline"; B="review-ai review-access record-ai record-access record-stops review-names record-contrast review-contrast"
for p in $([ "$3" = a ] && echo $A || echo $B); do ./run.sh "$1" "$2" "$p" | cut -c1-400 | head -9; done; echo "half $3 done"
