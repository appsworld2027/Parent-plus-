#!/bin/sh
# usage: run.sh script.mjs "args"
f=$(readlink -f "$1"); curl -s --noproxy '*' -m 900 "http://127.0.0.1:18142/?f=$(python3 -c 'import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1]))' "$f")&a=$(python3 -c 'import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1]))' "$2")"
