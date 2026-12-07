#!/bin/bash
cd "$(dirname "$0")"
[ -f ../logs/driver.pid ] && kill -9 "$(cat ../logs/driver.pid)" 2>/dev/null; sleep 1
nohup node driver.mjs > ../logs/driver.out 2>&1 & echo $! > ../logs/driver.pid; sleep 2
