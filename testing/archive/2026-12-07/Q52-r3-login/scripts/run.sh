#!/bin/bash
# usage: run.sh <module> <role> [size]
curl -s -m 900 "http://127.0.0.1:7952/run?file=$(pwd)/$1&role=$2&size=${3:-390x844}"
