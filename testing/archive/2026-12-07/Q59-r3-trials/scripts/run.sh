#!/bin/bash
# usage: run.sh <module.mjs> [sessions] [size]  -> runs module in the driver, saves raw output to logs/
M=$(realpath "$1"); S=${2:-coach}; Z=${3:-}
curl -s --max-time 300 "http://127.0.0.1:7959/run?file=$M&sessions=$S&size=$Z" | tee -a "$(dirname "$M")/../logs/$(basename "$M" .mjs).log"
