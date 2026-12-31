#!/usr/bin/env bash
# Swift unit tests of the iPhone half of the Class listener, without a phone or a simulator. On a Mac with Apple's sound tools, on Linux only what needs none.
set -euo pipefail
here=$(cd "$(dirname "$0")/../.." && pwd); at=${LISTENER_IOS_TESTS:-$(mktemp -d)}
rm -rf "$at/Sources" "$at/Tests"; mkdir -p "$at/Sources"
cp -R "$here"/tests/class-listener/ios/swift/. "$at/"
cp -R "$here/listener/modules/recorder/ios/Core" "$at/Sources/ListenerRecorder"
cp -R "$here/listener/modules/hear/ios/Core" "$at/Sources/ListenerHear"
if [ -d "$here/listener/modules/hear/ios/Vendor/Cactus.xcframework" ]; then rm -rf "$at/Cactus.xcframework"; cp -R "$here/listener/modules/hear/ios/Vendor/Cactus.xcframework" "$at/"; fi
cd "$at" && swift test "$@"
