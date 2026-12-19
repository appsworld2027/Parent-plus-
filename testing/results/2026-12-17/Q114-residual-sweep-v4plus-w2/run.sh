#!/bin/bash
# usage: run.sh script [timeout]
cd "$(dirname "$0")"; n=$(basename $1 .js); timeout ${2:-170} node scripts/$n.js > scripts/$n.log 2>&1; echo "exit $?" >> scripts/$n.log
