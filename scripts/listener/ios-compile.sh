#!/usr/bin/env bash
# The iPhone half of the Class listener on GitHub's free Mac: unit tests, then the app for the simulator and for a real iPhone, both unsigned. Called by the job listener-ios of android-preview.yml.
set -euo pipefail
root=$(cd "$(dirname "$0")/../.." && pwd); cd "$root"; out="$root/artifacts/listener-ios"; mkdir -p "$out"; facts="$out/facts.txt"; : > "$facts"
export NODE_ENV=production EXPO_NO_TELEMETRY=1 EXPO_NO_DOTENV=1 LANG=en_US.UTF-8 LISTENER_MODEL="$root/listener/modules/hear/ios/Vendor/shruti.cact"
say_() { echo "$*" | tee -a "$facts"; }
stage() { echo "::group::$1"; local t=$SECONDS; if "${@:2}" > "$out/$1.log" 2>&1; then echo '::endgroup::'; say_ "$1: PASS, $((SECONDS - t)) s"; else echo '::endgroup::'; say_ "$1: FAIL, $((SECONDS - t)) s"; grep -E 'error:|error |failed|Undefined|ld:' "$out/$1.log" | sort -u | head -60; echo '--- end of the log'; tail -40 "$out/$1.log"; return 1; fi; }
say_ "commit $(git rev-parse HEAD), $(xcodebuild -version | tr '\n' ' '), macOS $(sw_vers -productVersion), $(uname -m)"

stage fetch bash scripts/listener/ios-fetch.sh
bad=0
began=$(mktemp); reports() { sleep 15; find ~/Library/Logs/DiagnosticReports -name '*.ips' -newer "$began" -exec cp {} "$out/" \; || true; }
if ! stage unit-tests bash scripts/listener/ios-tests.sh; then bad=1 # a crash says nothing in the log: Apple's own report, and once more with the memory watched
  reports
  stage unit-tests-memory perl -e 'alarm 400; exec @ARGV' bash scripts/listener/ios-tests.sh --sanitize=address --filter SoundTests || true
fi
grep -E 'MEASURED|Executed [0-9]+ tests' "$out/unit-tests.log" | sed 's/^[[:space:]]*//' | sort -u | tee -a "$facts" || true
# What Apple's tools say on this Mac. It proves nothing about an iPhone, so it can fail without failing the job.
LISTENER_PROBE=1 stage apple-on-this-mac perl -e 'alarm 300; exec @ARGV' bash scripts/listener/ios-tests.sh --filter AppleProbe || say_ 'Apple on this Mac: NOT PROVED'
grep -E 'MEASURED' "$out/apple-on-this-mac.log" | sort -u | tee -a "$facts" || true

# Until the Android tracks have put their half here, a stand-in for the line that names our classes; never committed.
for m in recorder:ListenerRecorderModule hear:ListenerHearModule; do f="listener/modules/${m%%:*}/expo-module.config.json"
  if [ ! -f "$f" ]; then say_ "$f is not there yet: a stand-in is used"; echo "{\"platforms\":[\"apple\"],\"apple\":{\"modules\":[\"${m#*:}\"]}}" > "$f"; fi
done

cd listener
stage prebuild npx --no-install expo prebuild --platform ios --no-install --clean
cd ios
stage pods pod install
# The list from which the app starts its modules: one that is not in it does not exist for the app.
line=$(find Pods -name ExpoModulesProvider.swift -exec cat {} +)
for m in ListenerRecorder ListenerHear; do grep -q "$m" Podfile.lock && [ "$(grep -c "${m}Module.self" <<<"$line" || true)" != 0 ] || { say_ "$m is not in the app's ExpoModulesProvider.swift: FAIL"; exit 1; }; done
space=$(ls -d *.xcworkspace) scheme=$(basename "$(ls -d *.xcworkspace)" .xcworkspace)
build() { xcodebuild -workspace "$space" -scheme "$scheme" -configuration Release -sdk "$1" -destination "generic/platform=$2" -derivedDataPath "$RUNNER_TEMP/derived-$1" ARCHS=arm64 ONLY_ACTIVE_ARCH=NO CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO COMPILER_INDEX_STORE_ENABLE=NO build; }
if stage simulator build iphonesimulator 'iOS Simulator'; then stage iphone build iphoneos 'iOS' || bad=1; else bad=1; fi
grep -hE "/listener/modules/.*warning:" "$out"/simulator.log "$out"/iphone.log 2>/dev/null | sort -u | sed "s|$root/||" | tee -a "$facts" || true

for sdk in iphonesimulator iphoneos; do
  app=$(ls -d "$RUNNER_TEMP/derived-$sdk/Build/Products/Release-$sdk/"*.app 2>/dev/null) || continue
  exe="$app/$(plutil -extract CFBundleExecutable raw "$app/Info.plist")"
  say_ "$sdk: $(du -sm "$app" | cut -f1) MB, background $(plutil -extract UIBackgroundModes json -o - "$app/Info.plist"), model $(shasum -a 256 "$app/shruti.cact" 2>/dev/null | cut -c1-12 || echo none), oldest iOS $(plutil -extract MinimumOSVersion raw "$app/Info.plist")"
  nm "$exe" 2>/dev/null | xcrun swift-demangle > "$RUNNER_TEMP/$sdk-symbols.txt" || true
  bash "$root/scripts/listener/ios-linked.sh" < "$RUNNER_TEMP/$sdk-symbols.txt" | sed "s/^/$sdk: /" | tee -a "$facts" || bad=1
  [ -f "$app/shruti.cact" ] || { say_ "$sdk: Shruti's file is not in the app: FAIL"; bad=1; }
done
if ls -d "$RUNNER_TEMP/derived-iphonesimulator/Build/Products/Release-iphonesimulator/"*.app >/dev/null 2>&1; then # does it start at all; tried also when a test failed, the job stays red then
  phone=$(xcrun simctl list devices available | grep -m1 -oE 'iPhone[^(]*\([0-9A-F-]{36}\)' | grep -oE '[0-9A-F-]{36}') || phone=''
  app=$(ls -d "$RUNNER_TEMP/derived-iphonesimulator/Build/Products/Release-iphonesimulator/"*.app)
  start() { xcrun simctl bootstatus "$phone" -b && xcrun simctl install "$phone" "$app" && xcrun simctl launch "$phone" com.parentplus.coach.listener && sleep 20 && xcrun simctl io "$phone" screenshot "$out/started.png" && xcrun simctl spawn "$phone" launchctl list | grep com.parentplus.coach.listener; }
  if [ -n "$phone" ]; then stage starts-in-the-simulator start || { bad=1; reports; }; else say_ 'no simulator here: start NOT RUN'; fi
fi
exit $bad
