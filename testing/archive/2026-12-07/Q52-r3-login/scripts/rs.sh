#!/bin/bash
cd "$(dirname "$0")"

nohup node driver.mjs > ../logs/driver.out 2>&1 & echo $! > ../logs/driver.pid; sleep 2
