#!/bin/bash
cd "$(dirname "$0")"
for p in /proc/[0-9]*; do c=$(tr '\0' ' ' < $p/cmdline 2>/dev/null); if [[ "$c" == "node driver.mjs "* ]] && [[ "$(readlink $p/cwd)" == "$PWD" ]]; then kill -9 ${p#/proc/}; fi; done
sleep 2; (setsid nohup node driver.mjs > ../logs/driver.out 2>&1 < /dev/null &); sleep 3; cat ../logs/driver.out
