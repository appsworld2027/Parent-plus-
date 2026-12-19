#!/bin/bash
f=$(realpath "$1"); shift; args=(--data-urlencode "file=$f"); for a in "$@"; do args+=(--data-urlencode "$a"); done
mkdir -p "$(dirname "$f")/../logs"; curl -s -m 900 -G "http://127.0.0.1:7953/run" "${args[@]}" | tee -a "$(dirname "$f")/../logs/$(basename "$f" .mjs).log"
