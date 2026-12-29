#!/usr/bin/env bash
# P351: the app of a checkout, built once and served on a port: server.sh <checkout> <port>. Local only, answers come from the fixtures of testing/v6.
set -euo pipefail
cd "$1"; [ -L node_modules ] && { rm node_modules; cp -al /home/user/Parent-plus-/node_modules node_modules; } # the bundler does not follow a link out of the folder
export CI=1 EXPO_NO_TELEMETRY=1 EXPO_NO_DOTENV=1 EXPO_NO_METRO_LAZY=1 EXPO_PUBLIC_COACH_V6=on EXPO_PUBLIC_GOOGLE_AUTH=simulated EXPO_PUBLIC_PERSONALISED_SPACE=on $(node -e "
const b=require('node:fs').readFileSync('playwright.config.ts','utf8');for(const m of b.matchAll(/(EXPO_PUBLIC_\w+): '([^']*)'/g))console.log(m[1]+'='+m[2])" | grep -vE 'COACH_V6|GOOGLE_AUTH|PERSONALISED')
exec npm run web -- --host localhost --port "$2" --clear
