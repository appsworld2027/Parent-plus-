#!/bin/bash
# usage: run.sh module [role] [size] [args]
D=$(cd $(dirname $0) && pwd)
curl -s --max-time ${T:-110} "localhost:7955/run?role=none&size=${3:-390x844}&args=${4:-}&file=$D/$1.mjs"
