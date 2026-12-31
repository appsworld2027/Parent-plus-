#!/usr/bin/env bash
# Shruti for the iPhone: its maker's engine (Cactus 4.2.2, Apache-2.0) and the lab's own model file, each only with the hash written here. Needs a Mac (xcodebuild). Never goes into Git.
set -euo pipefail
to=$(cd "$(dirname "$0")/../.." && pwd)/listener/modules/hear/ios/Vendor
engine=https://huggingface.co/Cactus-Compute/cactus/resolve/d5ad8824d2f5305114f9b2eceb1e7c682b4edfc1/releases/4.2.2
model=https://huggingface.co/udgamlabs/Shruti/resolve/29e4af5a84e9cd9361f161f6ee7f1b137e2c1072/shruti.cact
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
get() { mkdir -p "$(dirname "$2")"; curl -fsSL --retry 4 --retry-all-errors -o "$2" "$1"; echo "$3  $2" | shasum -a 256 -c - >/dev/null || { echo "Another file than the one that was checked: $1" >&2; exit 1; }; }
get "$engine/ios-arm64/libcactus.a" "$work/ios-arm64/libcactus.a" af29815a0518dfe1ec792dfc99fcadc8dc64eb2ba7d2648648f58b8d5d6324a4
get "$engine/ios-sim-arm64/libcactus.a" "$work/ios-sim-arm64/libcactus.a" 4c1603c6a692ff7de41a3e62ba28ea0b8ba67f04f79132b53c891f4971606259
get "$engine/macos-arm64/libcactus.a" "$work/macos-arm64/libcactus.a" 752bbc33ebe4ddf0028d0aaec20f006800c79f90e96248aa888017823f4870d5
get "$engine/ios-arm64/cactus.h" "$work/headers/cactus.h" 79d1afac0ae2945590b55253de71a69c4e8ac79bd4e7d5d53bafd4ece36bab1b
get "$model" "$work/shruti.cact" b189e954aaed4a9fd41acbad3ac05e486381e96325b22a4c695b9ea5153d7065
printf 'module Cactus {\n  header "cactus.h"\n  export *\n}\n' > "$work/headers/module.modulemap"
rm -rf "$to"; mkdir -p "$to"
xcodebuild -create-xcframework $(for a in ios-arm64 ios-sim-arm64 macos-arm64; do echo -library "$work/$a/libcactus.a" -headers "$work/headers"; done) -output "$to/Cactus.xcframework"
mv "$work/shruti.cact" "$to/shruti.cact"
